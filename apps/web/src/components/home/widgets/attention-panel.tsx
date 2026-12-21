"use client";

import { AlertTriangle, ChevronRight, CircleAlert, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { useDeskAttention, usePilotAttention, type AttentionItem } from "@/datasource/insights";
import type { EvaluationFilter } from "@/datasource/sop";
import { cn } from "@/lib/cn";

const ICON = { critical: CircleAlert, warning: AlertTriangle, info: Info } as const;
const TONE = { critical: "text-critical", warning: "text-warning-text", info: "text-chart-1" } as const;

export function DeskAttentionPanel({ filter }: { filter: EvaluationFilter }) {
  return <AttentionPanel {...useDeskAttention(filter)} />;
}

export function PilotAttentionPanel({ filter }: { filter: EvaluationFilter }) {
  return <AttentionPanel {...usePilotAttention(filter)} />;
}

function AttentionPanel({ items, loading }: { items: AttentionItem[]; loading: boolean }) {
  const counts = { critical: items.filter((i) => i.tone === "critical").length, warning: items.filter((i) => i.tone === "warning").length };
  return (
    <Card
      title="Needs attention"
      description={items.length ? `${counts.critical} critical · ${counts.warning} warning` : undefined}
      padded={false}
      className="flex flex-col"
    >
      <div className="mt-4 flex-1 border-t">
        {loading && !items.length ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">Checking…</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-10 text-center">
            <CircleCheck className="size-5 text-good" aria-hidden />
            <p className="mt-2 text-sm font-medium">All clear</p>
            <p className="mt-0.5 text-xs text-muted-foreground">No breaches, risky accounts or pending invites for this period.</p>
          </div>
        ) : (
          <ul className="divide-y">
            {items.slice(0, 7).map((it) => {
              const Icon = ICON[it.tone];
              return (
                <li key={it.id}>
                  <Link href={it.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
                    <Icon className={cn("size-4 shrink-0", TONE[it.tone])} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{it.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{it.detail}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
