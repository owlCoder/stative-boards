import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { stativeBoardsDb?: Db };

function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL_LIMIT) || 10 });
  return drizzle(pool, { schema });
}

function getDb(): Db {
  if (!globalForDb.stativeBoardsDb) globalForDb.stativeBoardsDb = createDb();
  return globalForDb.stativeBoardsDb;
}

/** Lazy: the connection opens on the first query, so a build needs no database. */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const value = Reflect.get(getDb(), prop, receiver);
    return typeof value === "function" ? value.bind(getDb()) : value;
  },
});
