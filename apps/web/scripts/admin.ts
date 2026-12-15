/**
 * Create or promote a site admin from the command line:
 *
 *   npm run admin -- <username> [--name "Display Name"] [--password <pw>] [--reset]
 *   npm run admin -- --hash [--password <pw>]   # print a password + hash for ADMIN_BOOTSTRAP
 *
 * New usernames get an account (random password unless --password is given) and
 * existing ones are promoted. --reset also gives an existing admin a new password.
 * Reads DATABASE_URL / DATABASE_AUTH_TOKEN like the app. Prints the password once.
 */
import { randomBytes, randomInt, randomUUID, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { createClient } from "@libsql/client";
import { dbConfig } from "../src/lib/db/config.ts";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return ["scrypt", 16384, 8, 1, salt.toString("base64"), hash.toString("base64")].join("$");
}

function randomPassword(length = 14): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[randomInt(alphabet.length)];
  return out;
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? "") : undefined;
};
if (args.includes("--hash")) {
  const pw = flag("password") || randomPassword();
  console.log(`password: ${flag("password") ? "(the one you gave)" : pw}\nhash:     ${await hashPassword(pw)}`);
  process.exit(0);
}
const username = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"))?.trim().toLowerCase();
if (!username || !/^[a-z0-9_.-]{3,24}$/.test(username)) {
  console.error('Usage: npm run admin -- <username> [--name "Display Name"] [--password <pw>] [--reset]\nUsernames are 3–24 characters: letters, numbers, _ . -');
  process.exit(1);
}
const given = flag("password");
if (given !== undefined && given.length < 8) {
  console.error("Passwords need at least 8 characters.");
  process.exit(1);
}

const { url, authToken } = dbConfig();
const db = createClient({ url, authToken });
const existing = await db.execute({ sql: "select id, display_name from users where username = ?", args: [username] });
const row = existing.rows[0];

if (row) {
  await db.execute({ sql: "update users set role = 'admin' where id = ?", args: [row.id as string] });
  let note = "";
  if (args.includes("--reset") || given) {
    const password = given || randomPassword();
    await db.execute({ sql: "update users set password_hash = ? where id = ?", args: [await hashPassword(password), row.id as string] });
    await db.execute({ sql: "delete from sessions where user_id = ?", args: [row.id as string] });
    note = given ? "\n  password: (the one you gave)" : `\n  password: ${password}`;
  }
  console.log(`✓ @${username} (${row.display_name}) is now an admin.${note}`);
} else {
  const password = given || randomPassword();
  await db.execute({
    sql: "insert into users (id, username, display_name, password_hash, role, created_at) values (?, ?, ?, ?, 'admin', ?)",
    args: [randomUUID(), username, flag("name") || username, await hashPassword(password), Date.now()],
  });
  console.log(`✓ Created admin @${username}\n  password: ${given ? "(the one you gave)" : password}\n  Sign in, then change it under Settings → Password.`);
}
db.close();
