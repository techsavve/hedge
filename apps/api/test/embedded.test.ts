import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Pool } from "@hedge/db";
import express from "express";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { dispatchExpress } from "../src/embedded.ts";
import { createLogger } from "../src/lib/logger.ts";

function makeTestApp() {
  const config = loadConfig({
    DATABASE_URL: "postgres://unused",
    ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"),
    NODE_ENV: "test",
  });
  const db = { query: () => Promise.reject(new Error("db must not be used")) } as unknown as Pool;
  return createApp({ config, db, mailer: null, log: createLogger("silent") });
}

test("dispatchExpress handles GET /healthz and 404 with security headers", async () => {
  const app = makeTestApp();

  const ok = await dispatchExpress(app, new Request("https://example.com/api/healthz"), "/healthz");
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { status: "ok" });

  const missing = await dispatchExpress(app, new Request("https://example.com/api/nope"), "/nope");
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("x-content-type-options"), "nosniff");
});

test("dispatchExpress forwards JSON bodies, query params, cookies, and multiple Set-Cookie headers", async () => {
  const app = express();
  app.use(express.json());
  app.post("/echo", (req, res) => {
    res.cookie("a", "1", { httpOnly: true, path: "/" });
    res.cookie("b", "2", { httpOnly: true, path: "/" });
    res.status(201).json({
      query: req.query,
      body: req.body,
      cookie: req.headers.cookie,
    });
  });
  app.delete("/empty", (_req, res) => {
    res.status(204).end();
  });

  const postRes = await dispatchExpress(
    app,
    new Request("https://example.com/api/echo?foo=bar", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: "hedge_sid=abc123",
      },
      body: JSON.stringify({ hello: "world" }),
    }),
    "/echo?foo=bar",
  );

  assert.equal(postRes.status, 201);
  assert.deepEqual(await postRes.json(), {
    query: { foo: "bar" },
    body: { hello: "world" },
    cookie: "hedge_sid=abc123",
  });
  assert.equal(postRes.headers.getSetCookie().length, 2);

  const emptyRes = await dispatchExpress(
    app,
    new Request("https://example.com/api/empty", { method: "DELETE" }),
    "/empty",
  );
  assert.equal(emptyRes.status, 204);
  assert.equal(await emptyRes.text(), "");
});

test("dispatchExpress enforces auth on protected routes without a session", async () => {
  const app = makeTestApp();
  const res = await dispatchExpress(app, new Request("https://example.com/api/auth/session"), "/auth/session");
  assert.equal(res.status, 401);
});
