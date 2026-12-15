import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { dbConfig } from "./config";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __sogDb?: ReturnType<typeof makeDb> };

function makeDb() {
  const { url, authToken } = dbConfig();
  const client = createClient({ url, authToken });
  return drizzle(client, { schema });
}

/** One client per process (survives Next dev hot reloads). */
export const db = globalForDb.__sogDb ?? (globalForDb.__sogDb = makeDb());
export { schema };
