"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { RuleFailures } from "@/components/sop/dashboard/widgets/compliance/report/widget/rule-failures";
import { EvaluationLog } from "@/components/sop/dashboard/widgets/compliance/evaluations";
import { MtAccountsGrid } from "@/components/trading/dashboard/widgets/metatrader/accounts";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/card";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useCurrentUser } from "@/datasource/auth";
import { useReport, type EvaluationFilter, type EvaluationReportDto } from "@/datasource/sop";
import { useUsers } from "@/datasource/team";
import { downloadCsv } from "@/lib/csv";
import { describeRange, resolveRange, type RangeId } from "@/lib/date-range";
import { DeskAttentionPanel, PilotAttentionPanel } from "./widgets/attention-panel";
import { BookSummary } from "./widgets/book-summary";
import { KpiCards } from "./widgets/kpi-cards";
import { PilotPerformance } from "./widgets/pilot-performance";
import { RecentSessions } from "./widgets/recent-sessions";
import { TrendChart } from "./widgets/trend-chart";

const DEFAULT_RANGE: RangeId = "90d";

function usePeriod() {
  const [rangeId, setRangeId] = useState<RangeId>(DEFAULT_RANGE);
  const range = resolveRange(rangeId);
  const filter: EvaluationFilter = range.from ? { from: range.from, to: range.to } : {};
  const compareLabel = range.from ? (rangeId.startsWith("month:") || rangeId === "last-month" ? "previous month" : "previous period") : null;
  return { rangeId, setRangeId, range, filter, compareLabel };
}

/** Admin home: the whole desk for a period. */
export function AdminOverview() {
  const { rangeId, setRangeId, range, filter, compareLabel } = usePeriod();
  const { status, data, error, reload } = useReport(filter);

  return (
    <>
      <PageHeader
        title="Overview"
        meta={<span>Desk performance · {describeRange(range)}</span>}
        actions={
          <>
            <DateRangePicker value={rangeId} onChange={setRangeId} />
            <Button variant="secondary" disabled={!data?.pilots.length} onClick={() => data && exportReport(data, range.label)}>
              <Download aria-hidden /> Export
            </Button>
          </>
        }
      />
      <ReportGate status={status} data={data} error={error} reload={reload}>
        {(r) => (
          <div className="flex flex-col gap-5">
            <KpiCards report={r} compareLabel={compareLabel} />
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card title="Daily compliance" description="Average session score and outcomes per trading day">
                <TrendChart days={r.daily} />
              </Card>
              <DeskAttentionPanel filter={filter} />
            </div>
            <PilotPerformance pilots={r.pilots} />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card title="Failed checks" description="By rule, news days excluded">
                <RuleFailures rules={r.rules} />
              </Card>
              <BookSummary />
            </div>
            <RecentSessions filter={filter} showPilot />
          </div>
        )}
      </ReportGate>
    </>
  );
}

/** A pilot's dashboard. Pilots see their own; admins open any pilot's via /pilots/[id]. */
export function PilotOverview({ userId, name, accountCode }: { userId?: string; name: string; accountCode?: string | null }) {
  const { rangeId, setRangeId, range, filter: periodFilter, compareLabel } = usePeriod();
  const filter = { ...periodFilter, userId };
  const { status, data, error, reload } = useReport(filter);

  return (
    <>
      <PageHeader
        title={name}
        meta={
          <>
            {accountCode && <span className="font-mono text-[13px]">{accountCode}</span>}
            {accountCode && <span aria-hidden>·</span>}
            <span>{describeRange(range)}</span>
          </>
        }
        actions={<DateRangePicker value={rangeId} onChange={setRangeId} />}
      />
      <ReportGate status={status} data={data} error={error} reload={reload}>
        {(r) => (
          <div className="flex flex-col gap-5">
            <KpiCards report={r} compareLabel={compareLabel} />
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card title="Daily compliance" description="Average session score and outcomes per trading day">
                <TrendChart days={r.daily} />
              </Card>
              {userId ? (
                <Card title="Failed checks" description="By rule, news days excluded">
                  <RuleFailures rules={r.rules} />
                </Card>
              ) : (
                <PilotAttentionPanel filter={filter} />
              )}
            </div>
          </div>
        )}
      </ReportGate>
      <section className="mt-8">
        <SectionTitle>MetaTrader accounts</SectionTitle>
        <MtAccountsGrid pilotId={userId} />
      </section>
      <div className="mt-8">
        <EvaluationLog pilotId={userId} initialRange={rangeId} key={rangeId} />
      </div>
    </>
  );
}

function ReportGate({
  status,
  data,
  error,
  reload,
  children,
}: {
  status: string;
  data: EvaluationReportDto | null;
  error: string | null;
  reload: () => void;
  children: (r: EvaluationReportDto) => React.ReactNode;
}) {
  if (!data && (status === "loading" || status === "idle")) return <LoadingState label="Loading report" />;
  if (!data) return <ErrorState message={error} onRetry={reload} />;
  if (data.summary.totalSessions === 0) {
    return (
      <Card>
        <EmptyState title="No sessions in this period" body="Choose a longer range, or log sessions for these dates." />
      </Card>
    );
  }
  return <>{children(data)}</>;
}

function exportReport(r: EvaluationReportDto, label: string) {
  downloadCsv(
    `desk-report-${label.toLowerCase().replace(/\s+/g, "-")}`,
    ["Pilot", "Account ID", "Compliance %", "Sessions", "Compliant", "Breaches", "News days", "Wins", "Losses", "Win rate %"],
    [
      ...r.pilots.map((p) => [p.pilotName, p.accountCode, p.overallCompliance, p.totalSessions, p.compliantSessions, p.breaches, p.pendingSessions, p.wins, p.losses, p.winRate]),
      [
        "Desk total",
        "",
        r.summary.overallCompliance,
        r.summary.totalSessions,
        r.summary.compliantSessions,
        r.summary.breaches,
        r.summary.pendingSessions,
        r.summary.wins,
        r.summary.losses,
        r.summary.winRate,
      ],
    ],
  );
}

export function HomeDashboard() {
  const user = useCurrentUser();
  return user.role === "admin" ? <AdminOverview /> : <PilotOverview name={user.name} accountCode={user.accountCode} />;
}

/** Admin view of one pilot's dashboard. */
export function PilotDashboard({ id }: { id: string }) {
  const { users, loadUsers } = useUsers();
  const pilot = users.data.find((u) => u.id === id);
  if (!pilot && (users.status === "loading" || users.status === "idle")) return <LoadingState />;
  if (!pilot) return <ErrorState message={users.error ?? "This pilot doesn’t exist."} onRetry={loadUsers} />;
  return <PilotOverview userId={pilot.id} name={pilot.name} accountCode={pilot.accountCode} />;
}
