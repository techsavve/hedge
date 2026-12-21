"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Sparkline } from "@/components/ui/sparkline";
import { complianceTone, Meter } from "@/components/ui/stat";
import type { PilotSummaryDto } from "@/datasource/sop";
import { fmtPct } from "@/lib/format";

const columns: Column<PilotSummaryDto>[] = [
  {
    id: "pilot",
    header: "Pilot",
    sort: (p) => p.pilotName,
    csv: (p) => p.pilotName,
    cell: (p) => (
      <div className="min-w-0">
        <Link href={`/pilots/${p.userId}`} className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline">
          {p.pilotName}
        </Link>
        {p.accountCode && <p className="font-mono text-xs text-muted-foreground">{p.accountCode}</p>}
      </div>
    ),
  },
  { id: "code", header: "Account ID", csv: (p) => p.accountCode, cell: () => null, csvOnly: true },
  {
    id: "compliance",
    header: "Compliance",
    sort: (p) => p.overallCompliance,
    csv: (p) => p.overallCompliance,
    csvHeader: "Compliance %",
    headerClassName: "w-[24%] min-w-44",
    cell: (p) => (
      <div className="flex items-center gap-3">
        <Meter value={p.overallCompliance} tone={complianceTone(p.overallCompliance)} label={`${p.pilotName} compliance`} />
        <span className="w-14 shrink-0 text-right text-[13px] font-medium">{fmtPct(p.overallCompliance)}</span>
      </div>
    ),
  },
  {
    id: "trend",
    header: "Daily trend",
    headerClassName: "w-36",
    cell: (p) => <Sparkline values={p.trend} domain={[0, 100]} label={`${p.pilotName} daily compliance`} className="h-7 w-28" />,
  },
  { id: "sessions", header: "Sessions", align: "right", sort: (p) => p.totalSessions, csv: (p) => p.totalSessions, cell: (p) => p.totalSessions },
  { id: "compliant", header: "Compliant", align: "right", sort: (p) => p.compliantSessions, csv: (p) => p.compliantSessions, cell: (p) => p.compliantSessions },
  { id: "breaches", header: "Breaches", align: "right", sort: (p) => p.breaches, csv: (p) => p.breaches, cell: (p) => p.breaches },
  {
    id: "win",
    header: "Win rate",
    align: "right",
    sort: (p) => p.winRate,
    csv: (p) => p.winRate,
    csvHeader: "Win rate %",
    cell: (p) => (
      <span>
        {fmtPct(p.winRate)}
        <span className="block text-xs text-muted-foreground">
          {p.wins}W · {p.losses}L
        </span>
      </span>
    ),
  },
];

/** Every pilot in the period, weakest compliance first, sortable and exportable. */
export function PilotPerformance({ pilots }: { pilots: PilotSummaryDto[] }) {
  return (
    <Card title="Pilot performance" description="Sorted by compliance, lowest first. Select a pilot to open their dashboard." padded={false}>
      <div className="mt-4">
        <DataTable
          rows={pilots}
          columns={columns}
          rowKey={(p) => p.userId}
          initialSort={{ id: "compliance", dir: "asc" }}
          search={(p) => `${p.pilotName} ${p.accountCode ?? ""}`}
          searchPlaceholder="Search pilots"
          exportName="pilot-performance"
          empty="No pilot sessions in this period."
        />
      </div>
    </Card>
  );
}
