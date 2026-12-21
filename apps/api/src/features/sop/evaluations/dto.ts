import type { EvaluationRecord } from "@hedge/db";
import { EVALUATION_STATUSES, isoWeek, OUTCOMES, type EvaluationDto } from "@hedge/shared";
import { z } from "zod";
import { isoDate } from "../../../lib/params.ts";

const checkInput = z.object({ key: z.string().min(1).max(40), passed: z.boolean() });

export const evaluationBody = z.object({
  userId: z.string().uuid(),
  sessionDate: isoDate,
  outcome: z.enum(OUTCOMES),
  checks: z.array(checkInput).max(100),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type EvaluationBody = z.infer<typeof evaluationBody>;

export const updateEvaluationBody = evaluationBody.omit({ userId: true });
export type UpdateEvaluationBody = z.infer<typeof updateEvaluationBody>;

/** A whole day for several pilots at once (the "day sheet"). */
export const bulkBody = z.object({
  sessionDate: isoDate,
  entries: z
    .array(evaluationBody.omit({ sessionDate: true }))
    .min(1)
    .max(200),
});
export type BulkBody = z.infer<typeof bulkBody>;

export const listQuery = z.object({
  userId: z.string().uuid().optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  status: z.enum(EVALUATION_STATUSES).optional(),
});
export type ListQuery = z.infer<typeof listQuery>;

export function toEvaluationDto(e: EvaluationRecord): EvaluationDto {
  return {
    id: e.id,
    userId: e.userId,
    pilotName: e.pilotName,
    accountCode: e.accountCode,
    sessionDate: e.sessionDate,
    week: isoWeek(e.sessionDate),
    checks: e.checks,
    outcome: e.outcome,
    score: e.score,
    status: e.status,
    notes: e.notes,
    updatedAt: e.updatedAt.toISOString(),
  };
}
