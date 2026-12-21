/** Pure SOP compliance logic: scoring a session and summarising many. No I/O. */
import type {
  CheckResult,
  DailyComplianceDto,
  EvaluationStatus,
  EvaluationSummaryDto,
  Outcome,
  RuleBreachDto,
} from "./types.ts";

export const OUTCOME_LABELS: Record<Outcome, string> = {
  win: "Win",
  loss: "Loss",
  no_trade: "No Trade",
  news: "News",
};

export const STATUS_LABELS: Record<EvaluationStatus, string> = {
  compliant: "Compliant",
  breach: "Breach",
  pending: "Pending",
};

const round2 = (n: number): number => Math.round(n * 100) / 100;

/** Percentage of checks passed, 0..100 with two decimals. No checks scores 0. */
export function complianceScore(checks: readonly Pick<CheckResult, "passed">[]): number {
  if (checks.length === 0) return 0;
  const passed = checks.filter((c) => c.passed).length;
  return round2((passed / checks.length) * 100);
}

/**
 * A news day is "pending" whatever the checks say (the desk does not trade it);
 * otherwise a session is compliant only when every check passed.
 */
export function evaluationStatus(outcome: Outcome, score: number): EvaluationStatus {
  if (outcome === "news") return "pending";
  return score >= 100 ? "compliant" : "breach";
}

/** ISO-8601 week number of a YYYY-MM-DD date. */
export function isoWeek(date: string): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t.getTime() - yearStart) / 86_400_000 + 1) / 7);
}

export interface SummaryInput {
  userId: string;
  score: number;
  /** When given, the average uses the unrounded pass rate (as the spreadsheet does). */
  checks?: readonly Pick<CheckResult, "passed">[];
  status: EvaluationStatus;
  outcome: Outcome;
}

const rawScore = (r: SummaryInput): number =>
  r.checks ? (r.checks.length ? (r.checks.filter((c) => c.passed).length / r.checks.length) * 100 : 0) : r.score;

export function summarize(rows: readonly SummaryInput[]): EvaluationSummaryDto {
  const total = rows.length;
  const compliant = rows.filter((r) => r.status === "compliant").length;
  const pending = rows.filter((r) => r.status === "pending").length;
  const wins = rows.filter((r) => r.outcome === "win").length;
  const losses = rows.filter((r) => r.outcome === "loss").length;
  return {
    totalSessions: total,
    overallCompliance: total ? round2(rows.reduce((s, r) => s + rawScore(r), 0) / total) : 0,
    compliantSessions: compliant,
    breaches: total - compliant,
    pendingSessions: pending,
    winRate: wins + losses ? round2((wins / (wins + losses)) * 100) : null,
    wins,
    losses,
    activePilots: new Set(rows.map((r) => r.userId)).size,
  };
}

/** How often each rule failed, excluding news days (where nothing is traded). */
export function ruleBreaches(rows: readonly { outcome: Outcome; checks: CheckResult[] }[]): RuleBreachDto[] {
  const byKey = new Map<string, RuleBreachDto>();
  for (const row of rows) {
    for (const c of row.checks) {
      const entry = byKey.get(c.key) ?? { key: c.key, label: c.label, failures: 0 };
      if (!c.passed && row.outcome !== "news") entry.failures += 1;
      byKey.set(c.key, entry);
    }
  }
  return [...byKey.values()];
}

export function dailyCompliance(
  rows: readonly { sessionDate: string; score: number; status: EvaluationStatus; checks?: readonly Pick<CheckResult, "passed">[] }[],
): DailyComplianceDto[] {
  const byDate = new Map<string, { total: number; n: number; pending: number; compliant: number; breaches: number }>();
  for (const r of rows) {
    const e = byDate.get(r.sessionDate) ?? { total: 0, n: 0, pending: 0, compliant: 0, breaches: 0 };
    e.total += rawScore({ userId: "", score: r.score, status: r.status, outcome: "win", checks: r.checks });
    e.n += 1;
    if (r.status === "pending") e.pending += 1;
    else if (r.status === "compliant") e.compliant += 1;
    else e.breaches += 1;
    byDate.set(r.sessionDate, e);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, e]) => ({ date, compliance: round2(e.total / e.n), sessions: e.n, pending: e.pending, compliant: e.compliant, breaches: e.breaches }));
}

/**
 * The equally long range that ends the day before `from` (inclusive dates, YYYY-MM-DD).
 * A calendar month maps to the previous calendar month so "October" compares with "September".
 */
export function previousPeriod(from: string, to: string): { from: string; to: string } {
  const day = 86_400_000;
  const f = Date.parse(`${from}T00:00:00Z`);
  const t = Date.parse(`${to}T00:00:00Z`);
  const fd = new Date(f);
  const nextDay = new Date(t + day);
  const wholeMonth = fd.getUTCDate() === 1 && nextDay.getUTCDate() === 1 && nextDay.getUTCMonth() === (fd.getUTCMonth() + 1) % 12;
  if (wholeMonth) {
    const start = new Date(Date.UTC(fd.getUTCFullYear(), fd.getUTCMonth() - 1, 1));
    const end = new Date(f - day);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  const len = Math.round((t - f) / day) + 1;
  return { from: new Date(f - len * day).toISOString().slice(0, 10), to: new Date(f - day).toISOString().slice(0, 10) };
}

/* ---------- MetaTrader account metrics ---------- */

export interface AccountMetricsInput {
  startingBalance: number;
  balance: number;
  equity: number;
  profitTargetPct: number;
  maxDrawdownPct: number;
}

export interface AccountMetrics {
  profit: number;
  profitPct: number;
  /** Share of the profit target reached, 0..100. */
  targetProgress: number;
  /** Drawdown from the starting balance measured on equity, in percent. */
  drawdownPct: number;
  /** Share of the max drawdown allowance used, 0..100. */
  drawdownUsed: number;
}

export function accountMetrics(a: AccountMetricsInput): AccountMetrics {
  const start = a.startingBalance || 1;
  const profit = round2(a.balance - a.startingBalance);
  const profitPct = round2((profit / start) * 100);
  const drawdownPct = round2(Math.max(0, ((a.startingBalance - a.equity) / start) * 100));
  const clamp = (n: number) => Math.min(100, Math.max(0, round2(n)));
  return {
    profit,
    profitPct,
    targetProgress: a.profitTargetPct > 0 ? clamp((profitPct / a.profitTargetPct) * 100) : 0,
    drawdownPct,
    drawdownUsed: a.maxDrawdownPct > 0 ? clamp((drawdownPct / a.maxDrawdownPct) * 100) : 0,
  };
}
