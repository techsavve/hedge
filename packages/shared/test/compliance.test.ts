import { strict as assert } from "node:assert";
import { test } from "node:test";
import { accountMetrics, complianceScore, evaluationStatus, isoWeek, summarize } from "../src/compliance.ts";

const checks = (pattern: string) => [...pattern].map((c, i) => ({ key: `k${i}`, label: `k${i}`, passed: c === "P" }));

test("complianceScore matches the evaluation log", () => {
  assert.equal(complianceScore(checks("PPPPPPPPPPPPP")), 100);
  assert.equal(complianceScore(checks("PPFFPPPPPPPPP")), 84.62);
  assert.equal(complianceScore(checks("PPPPPPPPFFFFF")), 61.54);
  assert.equal(complianceScore(checks("FFPPPPPFFPFFP")), 53.85);
  assert.equal(complianceScore([]), 0);
});

test("evaluationStatus: news is pending, 100 is compliant, else breach", () => {
  assert.equal(evaluationStatus("news", 0), "pending");
  assert.equal(evaluationStatus("win", 100), "compliant");
  assert.equal(evaluationStatus("no_trade", 92.31), "breach");
});

test("isoWeek matches the log's week numbers", () => {
  assert.equal(isoWeek("2026-10-01"), 40);
  assert.equal(isoWeek("2026-10-05"), 41);
  assert.equal(isoWeek("2026-10-30"), 44);
  assert.equal(isoWeek("2027-01-01"), 53);
});

test("summarize: win rate ignores sessions without a trade", () => {
  const s = summarize([
    { userId: "a", score: 100, status: "compliant", outcome: "win" },
    { userId: "a", score: 50, status: "breach", outcome: "loss" },
    { userId: "b", score: 0, status: "pending", outcome: "news" },
  ]);
  assert.equal(s.totalSessions, 3);
  assert.equal(s.overallCompliance, 50);
  assert.equal(s.compliantSessions, 1);
  assert.equal(s.breaches, 2);
  assert.equal(s.winRate, 50);
  assert.equal(s.activePilots, 2);
});

test("accountMetrics", () => {
  const m = accountMetrics({ startingBalance: 100_000, balance: 104_000, equity: 95_000, profitTargetPct: 8, maxDrawdownPct: 10 });
  assert.equal(m.profitPct, 4);
  assert.equal(m.targetProgress, 50);
  assert.equal(m.drawdownPct, 5);
  assert.equal(m.drawdownUsed, 50);
});
