/**
 * Vercel build step (before `next build`): when a real database is configured,
 * apply migrations and create the bootstrap admin, so deploys need no manual step.
 * In preview mode (no database) instrumentation does this at startup instead.
 */
import { dbConfig } from "../src/lib/db/config.ts";
import { bootstrapDatabase } from "../src/lib/db/bootstrap.ts";

const cfg = dbConfig();
if (cfg.url.startsWith("file:")) {
  console.log("[db] no database configured: preview mode (data resets when the server restarts)");
} else {
  console.log(`[db] ${(await bootstrapDatabase(cfg)).join(", ")}`);
}
