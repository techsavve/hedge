"use client";

import { OUTCOME_LABELS, STATUS_LABELS } from "@hedge/shared";
import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { EvaluationDto } from "@/datasource/sop";
import { cn } from "@/lib/cn";
import { fmtDate } from "@/lib/format";
import { CheckMark, OutcomeBadge, StatusBadge } from "../../../../_shared/badges";

/**
 * The log, spreadsheet-style: one row per pilot per day, one column per SOP check.
 * Newest first; the day is printed once per group. Searchable, sortable, paged and exportable.
 */
export function EvaluationTable({
  rows,
  showPilot,
  onEdit,
  onDelete,
  toolbar,
}: {
  rows: EvaluationDto[];
  showPilot: boolean;
  onEdit?: (e: EvaluationDto) => void;
  onDelete?: (e: EvaluationDto) => void;
  toolbar?: ReactNode;
}) {
  // Columns follow the checks of the newest session; older sessions keep their own snapshot.
  const checks: { key: string; label: string }[] = [];
  for (const r of rows) for (const c of r.checks) if (!checks.some((x) => x.key === c.key)) checks.push({ key: c.key, label: c.label });

  const firstOfDay = (e: EvaluationDto, { index, page }: { index: number; page: EvaluationDto[] }) => index === 0 || page[index - 1]!.sessionDate !== e.sessionDate;

  const columns: Column<EvaluationDto>[] = [
    {
      id: "day",
      header: "Day",
      sort: (e) => e.sessionDate,
      csv: (e) => e.sessionDate,
      csvHeader: "Date",
      className: "whitespace-nowrap",
      cell: (e, ctx) =>
        firstOfDay(e, ctx) && (
          <>
            <span className="font-medium">{fmtDate(e.sessionDate)}</span>
            <span className="ml-2 text-xs text-muted-foreground">W{e.week}</span>
          </>
        ),
    },
    { id: "week", header: "Week", csv: (e) => e.week, cell: () => null, csvOnly: true },
    ...(showPilot
      ? [
          {
            id: "pilot",
            header: "Pilot",
            sort: (e: EvaluationDto) => e.pilotName,
            csv: (e: EvaluationDto) => e.pilotName,
            className: "whitespace-nowrap",
            cell: (e: EvaluationDto) => (
              <>
                <span className="font-medium">{e.pilotName}</span>
                {e.accountCode && <span className="ml-1.5 font-mono text-xs text-muted-foreground">{e.accountCode}</span>}
              </>
            ),
          } satisfies Column<EvaluationDto>,
        ]
      : []),
    { id: "account", header: "Account ID", csv: (e) => e.accountCode, cell: () => null, csvOnly: true },
    ...checks.map(
      (c): Column<EvaluationDto> => ({
        id: `check:${c.key}`,
        header: (
          <span className="mx-auto block max-h-32 overflow-hidden text-[11px] leading-tight text-ellipsis [writing-mode:vertical-rl] rotate-180" title={c.label}>
            {c.label}
          </span>
        ),
        csvHeader: c.label,
        csv: (e) => {
          const r = e.checks.find((x) => x.key === c.key);
          return e.outcome === "news" || !r ? "" : r.passed ? "pass" : "fail";
        },
        align: "center",
        headerClassName: "h-auto px-[3px] py-2.5 align-bottom",
        className: "px-[3px]",
        cell: (e) => {
          if (e.outcome === "news")
            return (
              <span className="text-muted-foreground/60" aria-label={`${c.label}: not scored (news day)`}>
                –
              </span>
            );
          const r = e.checks.find((x) => x.key === c.key);
          return r ? <CheckMark passed={r.passed} label={c.label} /> : <span className="text-muted-foreground/60">·</span>;
        },
      }),
    ),
    { id: "outcome", header: "Outcome", sort: (e) => e.outcome, csv: (e) => OUTCOME_LABELS[e.outcome], cell: (e) => <OutcomeBadge outcome={e.outcome} /> },
    {
      id: "score",
      header: "Score",
      align: "right",
      sort: (e) => e.score,
      csv: (e) => e.score,
      csvHeader: "Score %",
      cell: (e) => <span className={cn("font-medium", e.outcome === "news" && "font-normal text-muted-foreground")}>{e.score.toFixed(2)}%</span>,
    },
    { id: "status", header: "Status", sort: (e) => e.status, csv: (e) => STATUS_LABELS[e.status], cell: (e) => <StatusBadge status={e.status} /> },
    { id: "notes", header: "Notes", csv: (e) => e.notes, cell: () => null, csvOnly: true },
  ];

  if (onEdit || onDelete) {
    columns.push({
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      headerClassName: "w-16",
      className: "whitespace-nowrap text-right",
      cell: (e) => (
        <>
          {onEdit && (
            <button type="button" onClick={() => onEdit(e)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Edit ${e.pilotName} on ${e.sessionDate}`}>
              <Pencil className="size-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(e)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-critical-soft hover:text-critical-text"
              aria-label={`Delete ${e.pilotName} on ${e.sessionDate}`}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </>
      ),
    });
  }

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(e) => e.id}
      dense
      pageSize={40}
      search={showPilot ? (e) => `${e.pilotName} ${e.accountCode ?? ""} ${e.notes ?? ""}` : (e) => e.notes ?? ""}
      searchPlaceholder={showPilot ? "Search pilot or notes" : "Search notes"}
      exportName="sop-evaluations"
      toolbar={toolbar}
      rowClassName={(e, ctx) => (firstOfDay(e, ctx) && ctx.index > 0 ? "[&>td]:border-t [&>td]:border-t-border" : undefined)}
      empty="No sessions match these filters."
    />
  );
}
