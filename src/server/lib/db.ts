import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/server/db/schema";

declare global {
  var __pgPool: Pool | undefined;
  var __drizzleDb: NodePgDatabase<typeof schema> | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool(): Pool {
  if (!global.__pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not configured. Add it to .env.local to connect to PostgreSQL."
      );
    }
    global.__pgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }
  return global.__pgPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (!global.__drizzleDb) {
    global.__drizzleDb = drizzle(getPool(), { schema });
  }
  return global.__drizzleDb;
}

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    await getPool().query("SELECT 1");
    return { configured: true, connected: true };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : "Unknown database error",
    };
  }
}
