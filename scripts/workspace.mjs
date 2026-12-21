#!/usr/bin/env node
// Managed by cratbox. Installs and builds the monorepo in order: shared
// packages first, then the apps that use them. No dependencies.
//
//   node scripts/workspace.mjs setup            install + build everything
//   node scripts/workspace.mjs build [--only a,b]
//   node scripts/workspace.mjs test  [--only a,b]
//   node scripts/workspace.mjs list
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const manifest = JSON.parse(readFileSync(join(root, "cratbox.json"), "utf8"));
const [command = "setup", ...rest] = process.argv.slice(2);
const onlyIndex = rest.indexOf("--only");
const only = onlyIndex >= 0 ? new Set((rest[onlyIndex + 1] ?? "").split(",").filter(Boolean)) : null;

const packages = (manifest.packages ?? []).map((name) => ({ name, dir: join(root, "packages", name) }));
const apps = (manifest.apps ?? [])
  .filter((a) => !only || only.has(a.name))
  .map((a) => ({ ...a, dir: join(root, "apps", a.name) }))
  // apps/web can embed @hedge/api, so build/setup non-web apps first.
  .sort((a, b) => (a.name === "web" ? 1 : b.name === "web" ? -1 : 0));

const run = (cmd, args, cwd) => {
  console.log(`\n› ${cwd.replace(root, "")}: ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
};
const npm = (dir, ...args) => existsSync(join(dir, "package.json")) && run("npm", args, dir);
const script = (dir, name) => {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  if (pkg.scripts?.[name]) run("npm", ["run", name], dir);
};

const steps = {
  list() {
    for (const p of packages) console.log(`packages/${p.name}`);
    for (const a of apps) console.log(`apps/${a.name}  ${a.stack}${a.port ? `  :${a.port}` : ""}`);
  },
  setup() {
    for (const p of packages) { npm(p.dir, "ci"); script(p.dir, "build"); }
    for (const a of apps) if (existsSync(join(a.dir, "package-lock.json"))) npm(a.dir, "ci");
  },
  build() {
    for (const p of packages) script(p.dir, "build");
    for (const a of apps) if (existsSync(join(a.dir, "package.json"))) script(a.dir, "build");
  },
  test() {
    for (const p of packages) script(p.dir, "build");
    for (const a of apps) if (existsSync(join(a.dir, "package.json"))) { script(a.dir, "typecheck"); script(a.dir, "test"); }
  },
};

if (!steps[command]) {
  console.error(`unknown command "${command}" — use ${Object.keys(steps).join(", ")}`);
  process.exit(2);
}
steps[command]();
