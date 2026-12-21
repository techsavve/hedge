"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { OutcomeBadge, StatusBadge } from "@/components/sop/dashboard/widgets/_shared/badges";
import { Card } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/states";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useEvaluations, type EvaluationFilter } from "@/datasource/sop";
import { fmtDate } from "@/lib/format";

/** The newest sessions in the period, as a jumping-off point to the full log. */
export function RecentSessions({ filter, showPilot }: { filter: EvaluationFilter; showPilot: boolean }) {
  const list = useEvaluations(filter);
  const rows = list.data.slice(0, 8);
  return (
    <Card
      title="Latest sessions"
      padded={false}
      action={
        <Link href="/evaluations" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline">
          Full log <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      <div className="mt-4 border-t">
        {list.status === "loading" && !rows.length ? (
          <LoadingState />
        ) : rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">No sessions in this period.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Day</Th>
                {showPilot && <Th>Pilot</Th>}
                <Th>Outcome</Th>
                <Th className="text-right">Score</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="tabular">
              {rows.map((e) => (
                <Tr key={e.id}>
                  <Td className="whitespace-nowrap">{fmtDate(e.sessionDate)}</Td>
                  {showPilot && (
                    <Td className="whitespace-nowrap">
                      <Link href={`/pilots/${e.userId}`} className="font-medium underline-offset-4 hover:text-primary hover:underline">
                        {e.pilotName}
                      </Link>
                    </Td>
                  )}
                  <Td>
                    <OutcomeBadge outcome={e.outcome} />
                  </Td>
                  <Td className="text-right font-medium">{e.score.toFixed(2)}%</Td>
                  <Td>
                    <StatusBadge status={e.status} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </Card>
  );
}
