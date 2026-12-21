import { strict as assert } from "node:assert";
import { after, before, describe, test } from "node:test";
import { client, createActiveAdmin, startApi, TEST_DATABASE_URL, type TestApi } from "./helpers.ts";

const RULES = ["Morning Check-in", "Risk Cap", "One Trade Limit"];

describe("invite → login → evaluations → MetaTrader", { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let api: TestApi;
  const admin = () => client(api.url);
  let asAdmin: ReturnType<typeof client>;
  let asPilot: ReturnType<typeof client>;
  let pilotId = "";
  let otherPilotId = "";
  let ruleKeys: string[] = [];

  before(async () => {
    api = await startApi();
    await createActiveAdmin(api.db);
    asAdmin = admin();
    asPilot = client(api.url);
  });
  after(async () => api?.close());

  test("login rejects a wrong password with a generic message", async () => {
    const res = await asAdmin("POST", "/auth/session", { email: "admin@firm.test", password: "nope-nope" });
    assert.equal(res.status, 401);
    assert.equal(res.error?.message, "email or password is incorrect");
  });

  test("admin signs in and sets up SOP rules", async () => {
    const res = await asAdmin("POST", "/auth/session", { email: "ADMIN@firm.test", password: "admin-password" });
    assert.equal(res.status, 200);
    assert.equal(res.data.role, "admin");
    assert.match(res.headers.get("set-cookie") ?? "", /HttpOnly/i);
    for (const label of RULES) {
      const r = await asAdmin("POST", "/sop/rules", { label });
      assert.equal(r.status, 201);
      ruleKeys.push(r.data.key);
    }
    assert.deepEqual(ruleKeys, ["morning_check_in", "risk_cap", "one_trade_limit"]);
  });

  test("admin invites a pilot; the email carries a one-time link", async () => {
    const res = await asAdmin("POST", "/admin/users", { email: "pilot@firm.test", name: "Pilot One", role: "pilot" });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.status, "invited");
    assert.equal(res.data.user.accountCode, "CIS-P01");
    assert.equal(res.data.emailSent, true);
    pilotId = res.data.user.id;
    const mail = api.mailer.sent.at(-1)!;
    assert.equal(mail.to, "pilot@firm.test");
    assert.ok(mail.text.includes(res.data.inviteUrl));

    const other = await asAdmin("POST", "/admin/users", { email: "two@firm.test", name: "Pilot Two", role: "pilot" });
    assert.equal(other.data.user.accountCode, "CIS-P02");
    otherPilotId = other.data.user.id;

    const dup = await asAdmin("POST", "/admin/users", { email: "admin@firm.test", name: "x", role: "pilot" });
    assert.equal(dup.status, 409);
  });

  test("the pilot cannot sign in before accepting, then accepts and is signed in", async () => {
    const before = await asPilot("POST", "/auth/session", { email: "pilot@firm.test", password: "whatever-123" });
    assert.equal(before.status, 401);

    const token = api.mailer.sent.find((m) => m.to === "pilot@firm.test")!.text.match(/\/invite\/([\w-]+)/)![1]!;
    const info = await asPilot("GET", `/auth/invite/${token}`);
    assert.equal(info.status, 200);
    assert.equal(info.data.email, "pilot@firm.test");

    const short = await asPilot("POST", `/auth/invite/${token}/accept`, { password: "short" });
    assert.equal(short.status, 400);

    const accepted = await asPilot("POST", `/auth/invite/${token}/accept`, { password: "pilot-password" });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.status, "active");

    const me = await asPilot("GET", "/auth/session");
    assert.equal(me.data.email, "pilot@firm.test");

    const reuse = await client(api.url)("POST", `/auth/invite/${token}/accept`, { password: "another-password" });
    assert.equal(reuse.status, 410);
  });

  test("pilots cannot reach admin routes", async () => {
    assert.equal((await asPilot("GET", "/admin/users")).status, 403);
    assert.equal((await asPilot("POST", "/sop/rules", { label: "x" })).status, 403);
  });

  test("admin logs sessions; scores and status are computed on the server", async () => {
    const all = (passed: boolean[]) => ruleKeys.map((key, i) => ({ key, passed: passed[i]! }));
    const day = await asAdmin("POST", "/sop/evaluations/bulk", {
      sessionDate: "2026-10-06",
      entries: [
        { userId: pilotId, outcome: "win", checks: all([true, true, true]) },
        { userId: otherPilotId, outcome: "loss", checks: all([true, false, true]) },
      ],
    });
    assert.equal(day.status, 201);
    const mine = day.data.find((e: any) => e.userId === pilotId);
    assert.equal(mine.score, 100);
    assert.equal(mine.status, "compliant");
    assert.equal(mine.week, 41);
    const theirs = day.data.find((e: any) => e.userId === otherPilotId);
    assert.equal(theirs.score, 66.67);
    assert.equal(theirs.status, "breach");

    const news = await asAdmin("POST", "/sop/evaluations", { userId: pilotId, sessionDate: "2026-10-07", outcome: "news", checks: all([false, false, false]) });
    assert.equal(news.data.status, "pending");

    const unknown = await asAdmin("POST", "/sop/evaluations", { userId: pilotId, sessionDate: "2026-10-08", outcome: "win", checks: [{ key: "nope", passed: true }] });
    assert.equal(unknown.status, 400);
  });

  test("a pilot only sees their own sessions and report", async () => {
    const list = await asPilot("GET", `/sop/evaluations?userId=${otherPilotId}`);
    assert.equal(list.status, 200);
    assert.ok(list.data.length === 2 && list.data.every((e: any) => e.userId === pilotId));

    const report = await asPilot("GET", "/sop/evaluations/report");
    assert.equal(report.data.summary.totalSessions, 2);
    assert.equal(report.data.summary.winRate, 100);

    const adminReport = await asAdmin("GET", "/sop/evaluations/report");
    assert.equal(adminReport.data.summary.totalSessions, 3);
    assert.equal(adminReport.data.pilots.length, 2);
  });

  test("MetaTrader accounts: admin creates, pilot views own and reveals credentials", async () => {
    const created = await asAdmin("POST", "/trading/mt-accounts", {
      userId: pilotId,
      label: "100K Challenge",
      platform: "MT5",
      broker: "Demo Broker",
      server: "Demo-Server-01",
      login: "5012345",
      password: "s3cret-pass",
      startingBalance: 100000,
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.hasPassword, true);
    assert.equal("password" in created.data || "passwordEnc" in created.data, false);
    assert.equal(created.data.snapshots.length, 1);
    const id = created.data.id;

    const row = await api.db.query("SELECT password_enc FROM mt_accounts WHERE id = $1", [id]);
    assert.ok(!String(row.rows[0].password_enc).includes("s3cret"));

    const updated = await asAdmin("PATCH", `/trading/mt-accounts/${id}`, { balance: 103000, equity: 102500 });
    assert.equal(updated.data.snapshots.length, 2);

    const pilotList = await asPilot("GET", "/trading/mt-accounts");
    assert.equal(pilotList.data.length, 1);
    const creds = await asPilot("POST", `/trading/mt-accounts/${id}/credentials`);
    assert.equal(creds.data.password, "s3cret-pass");

    assert.equal((await asPilot("PATCH", `/trading/mt-accounts/${id}`, { balance: 1 })).status, 403);

    const outsider = client(api.url);
    assert.equal((await outsider("GET", `/trading/mt-accounts/${id}`)).status, 401);
  });

  test("disabling a pilot ends their sessions", async () => {
    const res = await asAdmin("PATCH", `/admin/users/${pilotId}`, { status: "disabled" });
    assert.equal(res.data.status, "disabled");
    assert.equal((await asPilot("GET", "/auth/session")).status, 401);
  });
});
