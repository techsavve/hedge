import { strict as assert } from "node:assert";
import { after, before, describe, test } from "node:test";
import { usersRepo } from "@hedge/db";
import { hashPassword } from "../src/lib/crypto.ts";
import { client, createActiveAdmin, startApi, TEST_DATABASE_URL, type TestApi } from "./helpers.ts";

const tokenFrom = (text: string): string => text.match(/\/reset-password\/([\w-]+)/)![1]!;

describe("password reset: self-service and admin-triggered", { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let api: TestApi;
  let asAdmin: ReturnType<typeof client>;
  let asPilot: ReturnType<typeof client>;
  let pilotId = "";
  let token = "";

  before(async () => {
    api = await startApi();
    await createActiveAdmin(api.db);
    const pilot = await usersRepo.create(api.db, {
      email: "pilot@firm.test",
      name: "Pilot One",
      role: "pilot",
      accountCode: "CIS-P01",
      status: "active",
      passwordHash: await hashPassword("old-password"),
    });
    pilotId = pilot.id;
    asAdmin = client(api.url);
    asPilot = client(api.url);
    assert.equal((await asAdmin("POST", "/auth/session", { email: "admin@firm.test", password: "admin-password" })).status, 200);
    assert.equal((await asPilot("POST", "/auth/session", { email: "pilot@firm.test", password: "old-password" })).status, 200);
  });
  after(async () => api?.close());

  test("forgot for an unknown email answers ok and sends nothing", async () => {
    const res = await client(api.url)("POST", "/auth/password/forgot", { email: "nobody@firm.test" });
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, { ok: true });
    assert.equal(api.mailer.sent.length, 0);
  });

  test("forgot for an invited (not yet active) user answers ok and sends nothing", async () => {
    await usersRepo.create(api.db, { email: "invited@firm.test", name: "Invited", role: "pilot", accountCode: null });
    const res = await client(api.url)("POST", "/auth/password/forgot", { email: "invited@firm.test" });
    assert.equal(res.status, 200);
    assert.equal(api.mailer.sent.length, 0);
  });

  test("forgot for an active user emails a working link; only the hash is stored", async () => {
    const res = await client(api.url)("POST", "/auth/password/forgot", { email: "PILOT@firm.test" });
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, { ok: true });
    assert.equal(api.mailer.sent.length, 1);
    const mail = api.mailer.sent[0]!;
    assert.equal(mail.to, "pilot@firm.test");
    assert.ok(mail.text.includes("http://web.test/reset-password/"));
    token = tokenFrom(mail.text);

    const stored = await api.db.query("SELECT token_hash FROM password_resets WHERE user_id = $1", [pilotId]);
    assert.equal(stored.rows.length, 1);
    assert.notEqual(stored.rows[0].token_hash, token);

    const info = await client(api.url)("GET", `/auth/password/reset/${token}`);
    assert.equal(info.status, 200);
    assert.equal(info.data.email, "pilot@firm.test");
    assert.ok(Date.parse(info.data.expiresAt) > Date.now());
  });

  test("unknown and malformed tokens are rejected", async () => {
    const unknown = await client(api.url)("GET", `/auth/password/reset/${"x".repeat(43)}`);
    assert.equal(unknown.status, 404);
    assert.equal(unknown.error?.code, "reset_invalid");
    const bad = await client(api.url)("GET", "/auth/password/reset/short");
    assert.equal(bad.status, 400);
  });

  test("reset sets the password, ends old sessions and signs the user in", async () => {
    const fresh = client(api.url);
    const short = await fresh("POST", `/auth/password/reset/${token}`, { password: "short" });
    assert.equal(short.status, 400);

    const res = await fresh("POST", `/auth/password/reset/${token}`, { password: "new-password" });
    assert.equal(res.status, 200);
    assert.equal(res.data.id, pilotId);
    assert.match(res.headers.get("set-cookie") ?? "", /hedge_sid=.+HttpOnly/i);

    assert.equal((await asPilot("GET", "/auth/session")).status, 401);
    assert.equal((await fresh("GET", "/auth/session")).data.email, "pilot@firm.test");

    const oldLogin = await client(api.url)("POST", "/auth/session", { email: "pilot@firm.test", password: "old-password" });
    assert.equal(oldLogin.status, 401);
    const newLogin = await client(api.url)("POST", "/auth/session", { email: "pilot@firm.test", password: "new-password" });
    assert.equal(newLogin.status, 200);

    const reuse = await client(api.url)("POST", `/auth/password/reset/${token}`, { password: "another-password" });
    assert.equal(reuse.status, 410);
    assert.equal(reuse.error?.code, "reset_used");
    assert.equal((await client(api.url)("GET", `/auth/password/reset/${token}`)).error?.code, "reset_used");
  });

  test("an expired link is refused", async () => {
    await client(api.url)("POST", "/auth/password/forgot", { email: "pilot@firm.test" });
    const expired = tokenFrom(api.mailer.sent.at(-1)!.text);
    await api.db.query("UPDATE password_resets SET expires_at = now() - interval '1 minute' WHERE user_id = $1 AND used_at IS NULL", [pilotId]);
    const info = await client(api.url)("GET", `/auth/password/reset/${expired}`);
    assert.equal(info.status, 410);
    assert.equal(info.error?.code, "reset_expired");
    const res = await client(api.url)("POST", `/auth/password/reset/${expired}`, { password: "newer-password" });
    assert.equal(res.status, 410);
    assert.equal(res.error?.code, "reset_expired");
  });

  test("a new link replaces the earlier unused one", async () => {
    await client(api.url)("POST", "/auth/password/forgot", { email: "pilot@firm.test" });
    const first = tokenFrom(api.mailer.sent.at(-1)!.text);
    await client(api.url)("POST", "/auth/password/forgot", { email: "pilot@firm.test" });
    const second = tokenFrom(api.mailer.sent.at(-1)!.text);
    assert.equal((await client(api.url)("GET", `/auth/password/reset/${first}`)).error?.code, "reset_invalid");
    assert.equal((await client(api.url)("GET", `/auth/password/reset/${second}`)).status, 200);
  });

  test("admin sends a reset link; pilots cannot", async () => {
    const pilot = client(api.url);
    await pilot("POST", "/auth/session", { email: "pilot@firm.test", password: "new-password" });
    const forbidden = await pilot("POST", `/admin/users/${pilotId}/password-reset`);
    assert.equal(forbidden.status, 403);

    const sentBefore = api.mailer.sent.length;
    const res = await asAdmin("POST", `/admin/users/${pilotId}/password-reset`);
    assert.equal(res.status, 200);
    assert.equal(res.data.emailSent, true);
    assert.match(res.data.resetUrl, /^http:\/\/web\.test\/reset-password\/[\w-]+$/);
    assert.equal(api.mailer.sent.length, sentBefore + 1);
    assert.ok(api.mailer.sent.at(-1)!.text.includes(res.data.resetUrl));
    assert.ok(api.mailer.sent.at(-1)!.text.includes("Desk Admin"));

    const t = res.data.resetUrl.split("/").at(-1);
    assert.equal((await client(api.url)("GET", `/auth/password/reset/${t}`)).data.email, "pilot@firm.test");
  });

  test("admin reset: a failed email still returns the link, with emailSent false", async () => {
    api.mailer.failNext = true;
    const res = await asAdmin("POST", `/admin/users/${pilotId}/password-reset`);
    assert.equal(res.status, 200);
    assert.equal(res.data.emailSent, false);
    assert.ok(res.data.resetUrl);
  });

  test("admin reset is refused for invited and disabled users; disabled links stop working", async () => {
    const invited = await usersRepo.findByEmail(api.db, "invited@firm.test");
    const r1 = await asAdmin("POST", `/admin/users/${invited!.id}/password-reset`);
    assert.equal(r1.status, 409);
    assert.equal(r1.error?.code, "user_not_active");

    const res = await asAdmin("POST", `/admin/users/${pilotId}/password-reset`);
    const t = res.data.resetUrl.split("/").at(-1);
    await asAdmin("PATCH", `/admin/users/${pilotId}`, { status: "disabled" });
    assert.equal((await client(api.url)("GET", `/auth/password/reset/${t}`)).error?.code, "account_disabled");
    assert.equal((await asAdmin("POST", `/admin/users/${pilotId}/password-reset`)).status, 409);

    const sentBefore = api.mailer.sent.length;
    const forgot = await client(api.url)("POST", "/auth/password/forgot", { email: "pilot@firm.test" });
    assert.equal(forgot.status, 200);
    assert.equal(api.mailer.sent.length, sentBefore);
  });
});
