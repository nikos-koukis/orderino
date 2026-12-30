import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalStore = globalThis as typeof globalThis & { orderinoPool?: Pool };

/** The pool lives on globalThis because dev hot reload re-runs this module and would open a new one each time. */
function getPool(): Pool {
  globalStore.orderinoPool ??= new Pool({
    connectionString: getEnv("DATABASE_URL"),
    max: 10,
    connectionTimeoutMillis: 5_000,
  });
  return globalStore.orderinoPool;
}

export function getDb(): Database {
  return drizzle(getPool(), { schema });
}

export async function closeDb(): Promise<void> {
  await globalStore.orderinoPool?.end();
  globalStore.orderinoPool = undefined;
}
