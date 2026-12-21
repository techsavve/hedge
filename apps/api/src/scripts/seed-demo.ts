/**
 * Loads the October 2026 SOP evaluation log: the 13 SOP rules, the 4 pilots
 * (as invited users, no password yet) and their 88 sessions. Safe to re-run.
 *
 *   npm run seed:demo
 */
import { createPool, evaluationsRepo, sopRulesRepo, usersRepo, withTransaction } from "@hedge/db";
import { complianceScore, evaluationStatus } from "@hedge/shared";
import { DEMO_PILOTS, DEMO_RULES, demoEvaluations } from "./data/october-2026.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(2);
}

const pool = createPool(url, 1);
try {
  await withTransaction(pool, async (tx) => {
    const existingRules = new Set((await sopRulesRepo.list(tx)).map((r) => r.key));
    for (const [i, r] of DEMO_RULES.entries()) {
      if (!existingRules.has(r.key)) await sopRulesRepo.create(tx, { key: r.key, label: r.label, description: null, sortOrder: i + 1 });
    }

    const ids = new Map<string, string>();
    for (const p of DEMO_PILOTS) {
      const user =
        (await usersRepo.findByEmail(tx, p.email)) ??
        (await usersRepo.create(tx, { email: p.email, name: p.name, role: "pilot", accountCode: p.accountCode }));
      ids.set(p.accountCode, user.id);
    }

    for (const e of demoEvaluations()) {
      const score = complianceScore(e.checks);
      await evaluationsRepo.upsert(tx, {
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
  });
  console.log(`seeded ${DEMO_RULES.length} rules, ${DEMO_PILOTS.length} pilots, ${demoEvaluations().length} sessions`);
} finally {
  await pool.end();
}
