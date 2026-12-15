/**
 * Where the database lives. Plain module (no "server-only") so scripts and
 * instrumentation can share it.
 *
 * - DATABASE_URL / DATABASE_AUTH_TOKEN, or the TURSO_DATABASE_URL / TURSO_AUTH_TOKEN
 *   pair that Vercel's Turso integration sets.
 * - Neither on Vercel: a throwaway SQLite file in /tmp ("preview" mode — data resets
 *   whenever the server instance restarts).
 * - Neither locally: file:local.db.
 */
export interface DbConfig {
  url: string;
  authToken: string | undefined;
  /** Data lives only as long as this server instance. */
  ephemeral: boolean;
}

export function dbConfig(env: Record<string, string | undefined> = process.env): DbConfig {
  const configured = env.DATABASE_URL || env.TURSO_DATABASE_URL;
  const url = configured || (env.VERCEL ? "file:/tmp/sciolyguide.db" : "file:local.db");
  return {
    url,
    authToken: env.DATABASE_AUTH_TOKEN || env.TURSO_AUTH_TOKEN || undefined,
    ephemeral: !configured && !!env.VERCEL,
  };
}
