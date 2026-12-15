/**
 * Runs once per server instance before it serves requests. In preview mode (on
 * Vercel with no database configured) the SQLite file in /tmp starts empty, so
 * migrate it and create the bootstrap admin. SOG_AUTO_MIGRATE=1 does the same
 * for a real database.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { dbConfig } = await import("./lib/db/config");
  const cfg = dbConfig();
  if (!cfg.ephemeral && process.env.SOG_AUTO_MIGRATE !== "1") return;
  const { bootstrapDatabase } = await import("./lib/db/bootstrap");
  try {
    const notes = await bootstrapDatabase(cfg);
    console.log(`[db] ${cfg.ephemeral ? "preview database" : "database"}: ${notes.join(", ")}`);
  } catch (e) {
    console.error("[db] bootstrap failed", e);
  }
}
