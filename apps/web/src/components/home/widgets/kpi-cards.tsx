import type { ReactNode } from "react";
import { Delta } from "@/components/ui/delta";
import { Sparkline } from "@/components/ui/sparkline";
import type { EvaluationReportDto } from "@/datasource/sop";
import { fmtPct } from "@/lib/format";

/** The four headline metrics for the period, each with its change vs the previous period and a daily trend. */
export function KpiCards({ report, compareLabel }: { report: EvaluationReportDto; compareLabel: string | null }) {
  const s = report.summary;
  const p = report.previous && report.previous.totalSessions > 0 ? report.previous : null;
  const traded = report.daily.filter((d) => d.sessions > d.pending);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        label="SOP compliance"
        value={fmtPct(s.overallCompliance)}
        delta={<Delta current={s.overallCompliance} previous={p?.overallCompliance} unit="pp" />}
        compareLabel={compareLabel}
        hasPrior={Boolean(p)}
        chart={<Sparkline values={traded.map((d) => d.compliance)} domain={[0, 100]} label="Daily compliance" />}
        footer={
          <>
            Desk target <span className="font-medium text-foreground">90%</span>
          </>
        }
      />
      <Kpi
        label="Sessions logged"
        value={s.totalSessions.toLocaleString()}
        delta={<Delta current={s.totalSessions} previous={p?.totalSessions} unit="%" />}
        compareLabel={compareLabel}
        hasPrior={Boolean(p)}
        chart={<Sparkline values={report.daily.map((d) => d.sessions)} label="Sessions per day" />}
        footer={
          <>
            <span className="font-medium text-foreground">{s.pendingSessions}</span> on news days · <span className="font-medium text-foreground">{s.activePilots}</span>{" "}
            {s.activePilots === 1 ? "pilot" : "pilots"}
          </>
        }
      />
      <Kpi
        label="Breaches"
        value={s.breaches.toLocaleString()}
        delta={<Delta current={s.breaches} previous={p?.breaches} unit="%" goodWhen="down" />}
        compareLabel={compareLabel}
        hasPrior={Boolean(p)}
        chart={<Sparkline values={report.daily.map((d) => d.breaches)} tone="critical" label="Breaches per day" />}
        footer={
          <>
            <span className="font-medium text-foreground">{s.compliantSessions}</span> sessions fully compliant
          </>
        }
      />
      <Kpi
        label="Trade win rate"
        value={fmtPct(s.winRate)}
        delta={<Delta current={s.winRate} previous={p?.winRate} unit="pp" />}
        compareLabel={compareLabel}
        hasPrior={Boolean(p)}
        chart={<WinLoss wins={s.wins} losses={s.losses} />}
        footer={
          <>
            <span className="font-medium text-foreground">{s.wins}</span> wins · <span className="font-medium text-foreground">{s.losses}</span> losses
          </>
        }
      />
    </div>
  );
}

function Kpi({
  label,
  value,
  delta,
  compareLabel,
  hasPrior,
  chart,
  footer,
}: {
  label: string;
  value: string;
  delta: ReactNode;
  compareLabel: string | null;
  hasPrior: boolean;
  chart: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card shadow-card">
      <div className="px-5 pt-4">
        <h3 className="text-[13px] font-medium text-muted-foreground">{label}</h3>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <p className="tabular text-[28px] leading-none font-semibold tracking-tight text-foreground">{value}</p>
          {compareLabel && hasPrior && delta}
        </div>
        {compareLabel && <p className="mt-1.5 text-xs text-muted-foreground">{hasPrior ? `vs ${compareLabel}` : `No sessions in the ${compareLabel}`}</p>}
      </div>
      <div className="mt-auto px-5 pt-4 pb-3">{chart}</div>
      <p className="truncate border-t px-5 py-2.5 text-xs text-muted-foreground">{footer}</p>
    </section>
  );
}

/** Win/loss split as one bar, with labels so it never relies on colour alone. */
function WinLoss({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses;
  if (!total) return <div className="h-8 rounded bg-muted/60" role="img" aria-label="No trades in this period" />;
  const w = (wins / total) * 100;
  return (
    <div className="flex h-8 flex-col justify-center gap-1.5" role="img" aria-label={`${wins} wins and ${losses} losses`}>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        <span className="h-full rounded-l-full bg-good" style={{ width: `${w}%` }} />
        <span className="h-full flex-1 rounded-r-full bg-critical/70" />
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>Wins {Math.round(w)}%</span>
        <span>Losses {Math.round(100 - w)}%</span>
      </div>
    </div>
  );
}
