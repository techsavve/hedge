import { strict as assert } from "node:assert";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { Pool } from "@hedge/db";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { createLogger } from "../src/lib/logger.ts";

test("GET /healthz answers ok with security headers, without touching the database", async () => {
  const config = loadConfig({ DATABASE_URL: "postgres://unused", ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"), NODE_ENV: "test" });
  const db = { query: () => Promise.reject(new Error("db must not be used")) } as unknown as Pool;
  const server = createApp({ config, db, mailer: null, log: createLogger("silent") }).listen(0);
  try {
    await new Promise((r) => server.once("listening", r));
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/healthz`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok" });

    const api = await fetch(`http://127.0.0.1:${port}/nope`);
    assert.equal(api.status, 404);
    assert.equal(api.headers.get("x-content-type-options"), "nosniff");
  } finally {
    server.close();
  }
});

test("protected routes refuse requests without a session", async () => {
  const config = loadConfig({ DATABASE_URL: "postgres://unused", ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"), NODE_ENV: "test" });
  const db = { query: () => Promise.reject(new Error("db must not be used")) } as unknown as Pool;
  const server = createApp({ config, db, mailer: null, log: createLogger("silent") }).listen(0);
  try {
    await new Promise((r) => server.once("listening", r));
    const { port } = server.address() as AddressInfo;
    for (const path of ["/admin/users", "/sop/evaluations", "/trading/mt-accounts", "/auth/session"]) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      assert.equal(res.status, 401, path);
    }
  } finally {
    server.close();
  }
});
