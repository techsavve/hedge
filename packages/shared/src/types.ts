/** API DTOs shared by apps/api (responses) and apps/web (types). */

export const ROLES = ["admin", "pilot"] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ["invited", "active", "disabled"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  accountCode: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface InviteInfoDto {
  email: string;
  name: string;
  role: Role;
  expiresAt: string;
}

/** Reset-link lookup: who the link is for. */
export interface PasswordResetInfoDto {
  email: string;
  expiresAt: string;
}

/** Returned to an admin who triggers a reset for someone, so the link can be shared when email is not configured. */
export interface PasswordResetResultDto {
  resetUrl: string;
  emailSent: boolean;
}

export interface InviteResultDto {
  user: UserDto;
  /** The link sent by email. Returned to the admin so it can be shared when email is not configured. */
  inviteUrl: string;
  emailSent: boolean;
}

/* ---------- SOP compliance ---------- */

export interface SopRuleDto {
  id: string;
  key: string;
  label: string;
  description: string | null;
  sortOrder: number;
  active: boolean;
}

export const OUTCOMES = ["win", "loss", "no_trade", "news"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const EVALUATION_STATUSES = ["compliant", "breach", "pending"] as const;
export type EvaluationStatus = (typeof EVALUATION_STATUSES)[number];

export interface CheckResult {
  key: string;
  label: string;
  passed: boolean;
}

export interface EvaluationDto {
  id: string;
  userId: string;
  pilotName: string;
  accountCode: string | null;
  sessionDate: string; // YYYY-MM-DD
  week: number; // ISO week
  checks: CheckResult[];
  outcome: Outcome;
  score: number; // 0..100, two decimals
  status: EvaluationStatus;
  notes: string | null;
  updatedAt: string;
}

export interface EvaluationSummaryDto {
  totalSessions: number;
  overallCompliance: number;
  compliantSessions: number;
  breaches: number;
  pendingSessions: number;
  winRate: number | null;
  wins: number;
  losses: number;
  activePilots: number;
}

export interface PilotSummaryDto extends EvaluationSummaryDto {
  userId: string;
  pilotName: string;
  accountCode: string | null;
  /** Daily compliance for this pilot, oldest first, news-only days left out. For sparklines. */
  trend: number[];
}

export interface RuleBreachDto {
  key: string;
  label: string;
  failures: number;
}

export interface DailyComplianceDto {
  date: string;
  compliance: number;
  sessions: number;
  /** Sessions on a news day (not traded). */
  pending: number;
  /** Sessions that passed every check. */
  compliant: number;
  /** Scored sessions that missed at least one check (news days not included). */
  breaches: number;
}

export interface EvaluationReportDto {
  summary: EvaluationSummaryDto;
  /** Same figures for the equally long period just before `from`–`to`; null when the query has no date range. */
  previous: EvaluationSummaryDto | null;
  pilots: PilotSummaryDto[];
  rules: RuleBreachDto[];
  daily: DailyComplianceDto[];
}

/* ---------- MetaTrader accounts ---------- */

export const PLATFORMS = ["MT4", "MT5"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const ACCOUNT_PHASES = ["evaluation", "verification", "funded"] as const;
export type AccountPhase = (typeof ACCOUNT_PHASES)[number];

export const ACCOUNT_STATUSES = ["active", "passed", "failed", "paused"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export interface MtSnapshotDto {
  balance: number;
  equity: number;
  recordedAt: string;
}

export interface MtAccountDto {
  id: string;
  userId: string;
  pilotName: string;
  label: string;
  platform: Platform;
  broker: string;
  server: string;
  login: string;
  hasPassword: boolean;
  phase: AccountPhase;
  status: AccountStatus;
  currency: string;
  startingBalance: number;
  balance: number;
  equity: number;
  profitTargetPct: number;
  maxDrawdownPct: number;
  dailyDrawdownPct: number;
  terminalUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  snapshots?: MtSnapshotDto[];
}

export interface MtCredentialsDto {
  login: string;
  server: string;
  password: string | null;
}

/* ---------- envelope ---------- */

export interface ApiOk<T> {
  data: T;
}
export interface ApiErr {
  error: { code: string; message: string };
}
