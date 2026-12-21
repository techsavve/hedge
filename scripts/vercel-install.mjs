#!/usr/bin/env node
/**
 * Vercel installCommand helper (invoked from apps/web via `cd ../.. && node scripts/vercel-install.mjs`).
 * Installs and builds internal packages and @hedge/api before installing apps/web.
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

const run = (cmd, args, relDir) => {
  console.log(`\n› ${relDir}: ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd: join(root, relDir), stdio: "inherit" });
};

for (const pkg of ["packages/shared", "packages/db", "packages/infra"]) {
  run("npm", ["ci", "--no-audit", "--no-fund"], pkg);
  run("npm", ["run", "build"], pkg);
}

run("npm", ["ci", "--no-audit", "--no-fund"], "apps/api");
run("npm", ["run", "build"], "apps/api");

run("npm", ["ci", "--no-audit", "--no-fund"], "apps/web");
