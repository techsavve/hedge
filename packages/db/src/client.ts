import pg from "pg";

// numeric → number, date → 'YYYY-MM-DD' (never shifted into a local time zone).
pg.types.setTypeParser(1700, (v) => Number(v));
pg.types.setTypeParser(1082, (v) => v);

export type Pool = pg.Pool;
export type PoolClient = pg.PoolClient;
/** Anything that can run a query: the pool or a client inside a transaction. */
export interface Queryable {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]): Promise<pg.QueryResult<R>>;
}

export function createPool(connectionString: string, max?: number): Pool {
  const envMax = Number(process.env.PG_POOL_MAX);
  const resolvedMax =
    max ?? (Number.isInteger(envMax) && envMax > 0 ? envMax : process.env.VERCEL ? 5 : 10);

  const sslEnabled = process.env.DATABASE_SSL === "true" || process.env.DATABASE_SSL === "1";
  const ssl = sslEnabled
    ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" }
    : undefined;

  return new pg.Pool({
    connectionString,
    max: resolvedMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ...(ssl ? { ssl } : {}),
  });
}

export async function withTransaction<T>(pool: Pool, fn: (tx: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/** Postgres error code for a unique violation. */
export const isUniqueViolation = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
