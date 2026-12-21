#!/usr/bin/env node
/**
 * Vercel buildCommand helper (invoked from apps/web via `cd ../.. && node scripts/vercel-build.mjs`).
 * Runs pending Postgres migrations (when DATABASE_URL is configured and SKIP_MIGRATIONS !== "true"),
 * then builds the Next.js app.
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

const run = (cmd, args, relDir) => {
  console.log(`\n› ${relDir}: ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd: join(root, relDir), stdio: "inherit" });
};

const hasDb = Boolean(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);
if (hasDb && process.env.SKIP_MIGRATIONS !== "true") {
  run("npm", ["run", "migrate:prod"], "apps/api");
} else {
  console.log("\n› skipping database migrations (DATABASE_URL not set or SKIP_MIGRATIONS=true)");
}

run("npm", ["run", "build"], "apps/web");
