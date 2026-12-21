import type { Queryable } from "../client.ts";

export interface SopRuleRecord {
  id: string;
  key: string;
  label: string;
  description: string | null;
  sortOrder: number;
  active: boolean;
}

export type OutcomeValue = "win" | "loss" | "no_trade" | "news";
export type EvaluationStatusValue = "compliant" | "breach" | "pending";

export interface CheckValue {
  key: string;
  label: string;
  passed: boolean;
}

export interface EvaluationRecord {
  id: string;
  userId: string;
  pilotName: string;
  accountCode: string | null;
  sessionDate: string;
  checks: CheckValue[];
  outcome: OutcomeValue;
  score: number;
  status: EvaluationStatusValue;
  notes: string | null;
  updatedAt: Date;
}

const RULE_COLUMNS = `id, key, label, description, sort_order AS "sortOrder", active`;

export const sopRulesRepo = {
  async list(db: Queryable, filter: { activeOnly?: boolean } = {}): Promise<SopRuleRecord[]> {
    const { rows } = await db.query<SopRuleRecord>(
      `SELECT ${RULE_COLUMNS} FROM sop_rules WHERE ($1::boolean IS NOT TRUE OR active) ORDER BY sort_order, created_at`,
      [filter.activeOnly ?? false],
    );
    return rows;
  },

  async create(db: Queryable, input: { key: string; label: string; description: string | null; sortOrder?: number }): Promise<SopRuleRecord> {
    const { rows } = await db.query<SopRuleRecord>(
      `INSERT INTO sop_rules (key, label, description, sort_order)
       VALUES ($1, $2, $3, COALESCE($4, (SELECT COALESCE(max(sort_order), 0) + 1 FROM sop_rules)))
       RETURNING ${RULE_COLUMNS}`,
      [input.key, input.label, input.description, input.sortOrder ?? null],
    );
    return rows[0]!;
  },

  async update(
    db: Queryable,
    id: string,
    patch: Partial<Pick<SopRuleRecord, "label" | "description" | "sortOrder" | "active">>,
  ): Promise<SopRuleRecord | null> {
    const { rows } = await db.query<SopRuleRecord>(
      `UPDATE sop_rules SET
         label = COALESCE($2, label),
         description = CASE WHEN $3::boolean THEN $4 ELSE description END,
         sort_order = COALESCE($5, sort_order),
         active = COALESCE($6, active)
       WHERE id = $1 RETURNING ${RULE_COLUMNS}`,
      [id, patch.label ?? null, "description" in patch, patch.description ?? null, patch.sortOrder ?? null, patch.active ?? null],
    );
    return rows[0] ?? null;
  },

  async delete(db: Queryable, id: string): Promise<boolean> {
    const { rowCount } = await db.query("DELETE FROM sop_rules WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  },
};

const EVAL_SELECT = `SELECT e.id, e.user_id AS "userId", u.name AS "pilotName", u.account_code AS "accountCode",
  e.session_date AS "sessionDate", e.checks, e.outcome, e.score, e.status, e.notes, e.updated_at AS "updatedAt"
  FROM evaluations e JOIN users u ON u.id = e.user_id`;

export interface EvaluationFilter {
  userId?: string;
  from?: string;
  to?: string;
  status?: EvaluationStatusValue;
}

export const evaluationsRepo = {
  async list(db: Queryable, f: EvaluationFilter = {}): Promise<EvaluationRecord[]> {
    const { rows } = await db.query<EvaluationRecord>(
      `${EVAL_SELECT}
       WHERE ($1::uuid IS NULL OR e.user_id = $1)
         AND ($2::date IS NULL OR e.session_date >= $2)
         AND ($3::date IS NULL OR e.session_date <= $3)
         AND ($4::text IS NULL OR e.status = $4)
       ORDER BY e.session_date DESC, u.account_code NULLS LAST, u.name`,
      [f.userId ?? null, f.from ?? null, f.to ?? null, f.status ?? null],
    );
    return rows;
  },

  async findById(db: Queryable, id: string): Promise<EvaluationRecord | null> {
    const { rows } = await db.query<EvaluationRecord>(`${EVAL_SELECT} WHERE e.id = $1`, [id]);
    return rows[0] ?? null;
  },

  /** Insert, or replace the evaluation the pilot already has on that date. */
  async upsert(
    db: Queryable,
    input: {
      userId: string;
      sessionDate: string;
      checks: CheckValue[];
      outcome: OutcomeValue;
      score: number;
      status: EvaluationStatusValue;
      notes: string | null;
      createdBy: string | null;
    },
  ): Promise<string> {
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO evaluations (user_id, session_date, checks, outcome, score, status, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (user_id, session_date) DO UPDATE SET
         checks = EXCLUDED.checks, outcome = EXCLUDED.outcome, score = EXCLUDED.score,
         status = EXCLUDED.status, notes = EXCLUDED.notes, updated_at = now()
       RETURNING id`,
      [input.userId, input.sessionDate, JSON.stringify(input.checks), input.outcome, input.score, input.status, input.notes, input.createdBy],
    );
    return rows[0]!.id;
  },

  async update(
    db: Queryable,
    id: string,
    input: { sessionDate: string; checks: CheckValue[]; outcome: OutcomeValue; score: number; status: EvaluationStatusValue; notes: string | null },
  ): Promise<boolean> {
    const { rowCount } = await db.query(
      `UPDATE evaluations SET session_date = $2, checks = $3, outcome = $4, score = $5, status = $6, notes = $7, updated_at = now()
       WHERE id = $1`,
      [id, input.sessionDate, JSON.stringify(input.checks), input.outcome, input.score, input.status, input.notes],
    );
    return (rowCount ?? 0) > 0;
  },

  async delete(db: Queryable, id: string): Promise<boolean> {
    const { rowCount } = await db.query("DELETE FROM evaluations WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  },
};
