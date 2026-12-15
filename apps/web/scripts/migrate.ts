/**
 * Apply Drizzle migrations (and the ADMIN_BOOTSTRAP admin, if set):
 * `npm run db:migrate`. Reads DATABASE_URL / DATABASE_AUTH_TOKEN, or Vercel's
 * TURSO_DATABASE_URL / TURSO_AUTH_TOKEN.
 */
import { dbConfig } from "../src/lib/db/config.ts";
import { bootstrapDatabase } from "../src/lib/db/bootstrap.ts";

const cfg = dbConfig();
const notes = await bootstrapDatabase(cfg);
console.log(`✓ ${notes.join(", ")} on ${cfg.url.startsWith("file:") ? cfg.url : cfg.url.replace(/\/\/.*@/, "//")}`);
