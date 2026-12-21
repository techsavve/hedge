export type {
  CheckResult,
  DailyComplianceDto,
  EvaluationDto,
  EvaluationReportDto,
  EvaluationStatus,
  EvaluationSummaryDto,
  Outcome,
  PilotSummaryDto,
  RuleBreachDto,
  SopRuleDto,
} from "@hedge/shared";
import type { EvaluationStatus, Outcome } from "@hedge/shared";

export interface EvaluationFilter {
  userId?: string;
  from?: string;
  to?: string;
  status?: EvaluationStatus;
}

export interface EvaluationInput {
  userId: string;
  sessionDate: string;
  outcome: Outcome;
  checks: { key: string; passed: boolean }[];
  notes?: string | null;
}

export interface RuleInput {
  label: string;
  description?: string | null;
  sortOrder?: number;
  active?: boolean;
}

export const filterKey = (f: EvaluationFilter): string =>
  JSON.stringify([f.userId ?? "", f.from ?? "", f.to ?? "", f.status ?? ""]);
