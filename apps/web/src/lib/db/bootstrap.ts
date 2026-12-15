/**
 * Bring a database up to date: apply migrations, then make sure the bootstrap
 * admin exists. Used by instrumentation (preview mode) and the Vercel build step.
 *
 * ADMIN_BOOTSTRAP = "<username>:<password hash from `npm run admin -- --hash`>"
 * (a hash, never a password); ADMIN_BOOTSTRAP_NAME sets the display name.
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { DbConfig } from "./config";

/** The drizzle/ folder, wherever the app was started from. */
export function findMigrations(): string | null {
  for (const dir of [join(process.cwd(), "drizzle"), join(process.cwd(), "apps/web/drizzle")]) {
    if (existsSync(join(dir, "meta", "_journal.json"))) return dir;
  }
  return null;
}

export async function bootstrapDatabase(cfg: DbConfig, env: Record<string, string | undefined> = process.env): Promise<string[]> {
  const notes: string[] = [];
  const folder = findMigrations();
  if (!folder) throw new Error("drizzle/ migrations folder not found");
  const client = createClient({ url: cfg.url, authToken: cfg.authToken });
  try {
    await migrate(drizzle(client), { migrationsFolder: folder });
    notes.push("migrations applied");
    const spec = env.ADMIN_BOOTSTRAP?.trim();
    if (spec) {
      const i = spec.indexOf(":");
      const username = spec.slice(0, i).trim().toLowerCase();
      const hash = spec.slice(i + 1).trim();
      if (i > 0 && /^[a-z0-9_.-]{3,24}$/.test(username) && hash.startsWith("scrypt$")) {
        const found = await client.execute({ sql: "select id from users where username = ?", args: [username] });
        if (found.rows[0]) {
          await client.execute({ sql: "update users set role = 'admin' where username = ?", args: [username] });
        } else {
          await client.execute({
            sql: "insert into users (id, username, display_name, password_hash, role, created_at) values (?, ?, ?, ?, 'admin', ?)",
            args: [randomUUID(), username, env.ADMIN_BOOTSTRAP_NAME?.trim() || username, hash, Date.now()],
          });
          notes.push(`admin @${username} created`);
        }
      } else notes.push("ADMIN_BOOTSTRAP ignored (expected username:scrypt$…)");
    }
  } finally {
    client.close();
  }
  return notes;
}
