/** Applies pending migrations. Runs before the API starts (the "migrator" step). */
import { createPool, migrate } from "@hedge/db";

// Prefer a direct/unpooled connection when present (pg_advisory_lock requires session mode).
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL (or DATABASE_URL_UNPOOLED) is not set");
  process.exit(2);
}
const pool = createPool(url, 1);
try {
  const applied = await migrate(pool);
  console.log(applied.length ? `applied: ${applied.join(", ")}` : "database is up to date");
} finally {
  await pool.end();
}
