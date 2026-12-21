import { createPool, migrate, usersRepo, type Pool } from "@hedge/db";
import { createFakeMailer } from "@hedge/infra";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { hashPassword } from "../src/lib/crypto.ts";
import { createLogger } from "../src/lib/logger.ts";

/** Postgres for API tests. Tests that need it are skipped when it is unset. */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;

export interface TestApi {
  url: string;
  db: Pool;
  mailer: ReturnType<typeof createFakeMailer>;
  close(): Promise<void>;
}

/** A fresh schema, the app on a random port, and a fake mailer. */
export async function startApi(): Promise<TestApi> {
  const db = createPool(TEST_DATABASE_URL!, 4);
  await db.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await migrate(db);
  const config = loadConfig({
    NODE_ENV: "test",
    DATABASE_URL: TEST_DATABASE_URL,
    ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    WEB_URL: "http://web.test",
    LOG_LEVEL: "silent",
  });
  const mailer = createFakeMailer();
  const app = createApp({ config, db, mailer, log: createLogger("silent") });
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    db,
    mailer,
    async close() {
      await new Promise((r) => server.close(r));
      await db.end();
    },
  };
}

export async function createActiveAdmin(db: Pool, email = "admin@firm.test", password = "admin-password") {
  return usersRepo.create(db, { email, name: "Desk Admin", role: "admin", accountCode: null, status: "active", passwordHash: await hashPassword(password) });
}

/** A tiny cookie-keeping client. */
export function client(base: string) {
  let cookie = "";
  return async function call(method: string, path: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0]!;
    const json = (await res.json()) as { data?: any; error?: { code: string; message: string } };
    return { status: res.status, data: json.data, error: json.error, headers: res.headers };
  };
}

/** Loads the October 2026 demo log (rules, 4 invited pilots, 88 sessions), as `npm run seed:demo` does. */
export async function seedOctober(db: Pool): Promise<Map<string, string>> {
  const { evaluationsRepo, sopRulesRepo } = await import("@hedge/db");
  const { complianceScore, evaluationStatus } = await import("@hedge/shared");
  const { DEMO_PILOTS, DEMO_RULES, demoEvaluations } = await import("../src/scripts/data/october-2026.ts");
  for (const [i, r] of DEMO_RULES.entries()) await sopRulesRepo.create(db, { key: r.key, label: r.label, description: null, sortOrder: i + 1 });
  const ids = new Map<string, string>();
  for (const p of DEMO_PILOTS) {
    const user = await usersRepo.create(db, { email: p.email, name: p.name, role: "pilot", accountCode: p.accountCode });
    ids.set(p.accountCode, user.id);
  }
  for (const e of demoEvaluations()) {
    const score = complianceScore(e.checks);
    await evaluationsRepo.upsert(db, {
      userId: ids.get(e.accountCode)!,
      sessionDate: e.sessionDate,
      checks: e.checks,
      outcome: e.outcome,
      score,
      status: evaluationStatus(e.outcome, score),
      notes: null,
      createdBy: null,
    });
  }
  return ids;
}
