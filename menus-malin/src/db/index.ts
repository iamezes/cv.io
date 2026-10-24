import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __menusPool?: Pool; __menusDb?: Database };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL n'est pas défini");
  return new Pool({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  });
}

/** Connexion partagée (réutilisée entre les rechargements à chaud en développement). */
export function getDb(): Database {
  if (!globalForDb.__menusDb) {
    globalForDb.__menusPool = createPool();
    globalForDb.__menusDb = drizzle(globalForDb.__menusPool, { schema });
  }
  return globalForDb.__menusDb;
}

export async function closeDb(): Promise<void> {
  await globalForDb.__menusPool?.end();
  globalForDb.__menusPool = undefined;
  globalForDb.__menusDb = undefined;
}

export { schema };
