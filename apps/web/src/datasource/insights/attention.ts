import { accountMetrics, type EvaluationReportDto, type MtAccountDto, type UserDto } from "@hedge/shared";

export type AttentionTone = "critical" | "warning" | "info";

export interface AttentionItem {
  id: string;
  tone: AttentionTone;
  title: string;
  detail: string;
  href: string;
}

/** Where compliance becomes a concern, matching the colour bands used across the app. */
export const COMPLIANCE_WATCH = 75;
/** Share of the drawdown allowance used before an account is flagged. */
export const DRAWDOWN_WATCH = 50;

/**
 * Turns already-loaded data into a short, ranked list of things someone should look at.
 * Pure: no fetching, so the same rules drive the overview panel and the notification menu.
 */
export function buildAttention(input: { report: EvaluationReportDto | null; accounts: MtAccountDto[]; users?: UserDto[]; isAdmin: boolean }): AttentionItem[] {
  const items: AttentionItem[] = [];
  const { report, accounts, users = [], isAdmin } = input;

  for (const a of accounts) {
    if (a.status === "failed") {
      items.push({
        id: `acct-failed-${a.id}`,
        tone: "critical",
        title: `${a.label} failed`,
        detail: isAdmin ? `${a.pilotName} · ${a.broker}` : a.broker,
        href: `/metatrader/${a.id}`,
      });
      continue;
    }
    if (a.status !== "active") continue;
    const m = accountMetrics(a);
    if (m.drawdownUsed >= DRAWDOWN_WATCH) {
      items.push({
        id: `acct-dd-${a.id}`,
        tone: m.drawdownUsed >= 80 ? "critical" : "warning",
        title: `${a.label} at ${Math.round(m.drawdownUsed)}% of drawdown limit`,
        detail: `${isAdmin ? `${a.pilotName} · ` : ""}equity floor ${Math.round(100 - a.maxDrawdownPct)}% of start`,
        href: `/metatrader/${a.id}`,
      });
    }
  }

  if (report) {
    const lastTraded = [...report.daily].reverse().find((d) => d.sessions > d.pending);
    if (lastTraded && lastTraded.breaches > 0) {
      items.push({
        id: `day-${lastTraded.date}`,
        tone: "warning",
        title: `${lastTraded.breaches} of ${lastTraded.sessions - lastTraded.pending} sessions breached SOP`,
        detail: `Latest trading day, ${new Date(`${lastTraded.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`,
        href: "/evaluations",
      });
    }
    if (isAdmin) {
      for (const p of report.pilots) {
        if (p.totalSessions > p.pendingSessions && p.overallCompliance < COMPLIANCE_WATCH) {
          items.push({
            id: `pilot-${p.userId}`,
            tone: "critical",
            title: `${p.pilotName} below ${COMPLIANCE_WATCH}% compliance`,
            detail: `${p.overallCompliance.toFixed(2)}% across ${p.totalSessions} sessions`,
            href: `/pilots/${p.userId}`,
          });
        }
      }
    }
  }

  if (isAdmin) {
    const invited = users.filter((u) => u.status === "invited");
    if (invited.length) {
      items.push({
        id: "invites",
        tone: "info",
        title: `${invited.length} invitation${invited.length === 1 ? "" : "s"} not accepted`,
        detail:
          invited
            .slice(0, 3)
            .map((u) => u.name)
            .join(", ") + (invited.length > 3 ? "…" : ""),
        href: "/users",
      });
    }
  }

  const rank = { critical: 0, warning: 1, info: 2 } as const;
  return items.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
