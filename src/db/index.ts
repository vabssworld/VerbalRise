import { drizzle as drizzlePg, NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

let poolSingleton: Pool | null = null;
let dbSingleton: AppDatabase | null = null;
let injectedTestDb: AppDatabase | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(injectedTestDb || process.env.DATABASE_URL);
}

/**
 * Allows automated tests (e.g. PGlite + Drizzle) to inject an isolated
 * transactional Postgres instance without changing runtime imports.
 */
export function setTestDb(db: AppDatabase | null): void {
  injectedTestDb = db;
}

export function getDb(): AppDatabase {
  if (injectedTestDb) {
    return injectedTestDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new DatabaseNotConfiguredError(
      "DATABASE_URL is not configured. Attach Neon Postgres (or set DATABASE_URL) to enable persistent accounts, payments, events, and chat."
    );
  }

  if (!dbSingleton) {
    const needsSsl =
      connectionString.includes("neon.tech") ||
      connectionString.includes("supabase") ||
      connectionString.includes("sslmode=require");

    poolSingleton = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });

    dbSingleton = drizzlePg(poolSingleton, { schema });
  }

  return dbSingleton;
}

export class DatabaseNotConfiguredError extends Error {
  readonly code = "DATABASE_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "DatabaseNotConfiguredError";
  }
}
