import { strict as assert } from "node:assert";
import { after, before, describe, test } from "node:test";
import { usersRepo } from "@hedge/db";
import { hashPassword } from "../src/lib/crypto.ts";
import { client, createActiveAdmin, seedOctober, startApi, TEST_DATABASE_URL, type TestApi } from "./helpers.ts";

describe("evaluation report on the October log", { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let api: TestApi;
  let asAdmin: ReturnType<typeof client>;
  let ids: Map<string, string>;

  before(async () => {
    api = await startApi();
    await createActiveAdmin(api.db);
    ids = await seedOctober(api.db);
    asAdmin = client(api.url);
    await asAdmin("POST", "/auth/session", { email: "admin@firm.test", password: "admin-password" });
  });
  after(async () => api?.close());

  test("a date range adds the previous period (September: empty); the headline numbers are unchanged", async () => {
    const res = await asAdmin("GET", "/sop/evaluations/report?from=2026-10-01&to=2026-10-31");
    assert.equal(res.status, 200);
    const { summary, previous } = res.data;
    assert.equal(summary.totalSessions, 88);
    assert.equal(summary.overallCompliance, 72.81);
    assert.equal(summary.compliantSessions, 34);
    assert.equal(summary.breaches, 54);
    assert.equal(summary.winRate, 54.17);
    assert.ok(previous);
    assert.equal(previous.totalSessions, 0);
    assert.equal(previous.winRate, null);
  });

  test("the previous period covers the same scope when it has data", async () => {
    // Second half of October vs the first half: same length, just before.
    const res = await asAdmin("GET", "/sop/evaluations/report?from=2026-10-17&to=2026-10-31");
    const first = await asAdmin("GET", "/sop/evaluations/report?from=2026-10-02&to=2026-10-16");
    assert.deepEqual(res.data.previous, first.data.summary);
  });

  test("without a range there is no previous period", async () => {
    const res = await asAdmin("GET", "/sop/evaluations/report");
    assert.equal(res.data.previous, null);
    assert.equal(res.data.summary.totalSessions, 88);
    const onlyFrom = await asAdmin("GET", "/sop/evaluations/report?from=2026-10-01");
    assert.equal(onlyFrom.data.previous, null);
  });

  test("each pilot has a trend of traded days, oldest first; daily rows carry compliant and breaches", async () => {
    const res = await asAdmin("GET", "/sop/evaluations/report");
    assert.equal(res.data.pilots.length, 4);
    for (const p of res.data.pilots) {
      assert.ok(Array.isArray(p.trend) && p.trend.length > 0);
      assert.ok(p.trend.every((n: unknown) => typeof n === "number"));
      // News-only days (e.g. 2026-10-02) are left out.
      assert.ok(p.trend.length < p.totalSessions);
    }
    const p01 = res.data.pilots.find((p: any) => p.accountCode === "CIS-P01");
    const own = await asAdmin("GET", `/sop/evaluations?userId=${p01.userId}`);
    const traded = own.data.filter((e: any) => e.outcome !== "news").sort((a: any, b: any) => a.sessionDate.localeCompare(b.sessionDate));
    assert.deepEqual(p01.trend, traded.map((e: any) => e.score));
    for (const d of res.data.daily) assert.equal(d.compliant + d.breaches + d.pending, d.sessions);
  });

  test("a pilot's previous period only covers themselves", async () => {
    const pilotId = ids.get("CIS-P02")!;
    await usersRepo.update(api.db, pilotId, { status: "active", passwordHash: await hashPassword("pilot-password") });
    const asPilot = client(api.url);
    const email = (await usersRepo.findById(api.db, pilotId))!.email;
    await asPilot("POST", "/auth/session", { email, password: "pilot-password" });
    const res = await asPilot("GET", `/sop/evaluations/report?from=2026-10-17&to=2026-10-31&userId=${ids.get("CIS-P01")}`);
    const adminView = await asAdmin("GET", `/sop/evaluations/report?from=2026-10-17&to=2026-10-31&userId=${pilotId}`);
    assert.equal(res.data.pilots.length, 1);
    assert.equal(res.data.pilots[0].userId, pilotId);
    assert.deepEqual(res.data.previous, adminView.data.previous);
    assert.equal(res.data.previous.activePilots, 1);
  });
});
