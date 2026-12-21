import { strict as assert } from "node:assert";
import { test } from "node:test";
import { complianceScore, evaluationStatus, summarize } from "@hedge/shared";
import { demoEvaluations } from "../src/scripts/data/october-2026.ts";

test("the October demo data reproduces the PDF's headline numbers", () => {
  const rows = demoEvaluations().map((e, i) => {
    const score = complianceScore(e.checks);
    return { userId: e.accountCode, score, status: evaluationStatus(e.outcome, score), outcome: e.outcome, checks: e.checks, i };
  });
  const s = summarize(rows);
  assert.equal(s.totalSessions, 88);
  assert.equal(s.overallCompliance, 72.81);
  assert.equal(s.compliantSessions, 34);
  assert.equal(s.breaches, 54);
  assert.equal(s.winRate, 54.17);
  assert.equal(s.activePilots, 4);
});
