import { OUTCOME_LABELS, STATUS_LABELS } from "@hedge/shared";
import { Check, Clock, Minus, Newspaper, TrendingDown, TrendingUp, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { EvaluationStatus, Outcome } from "@/datasource/sop";
import { cn } from "@/lib/cn";

const STATUS = {
  compliant: { tone: "good", icon: Check },
  breach: { tone: "critical", icon: X },
  pending: { tone: "warning", icon: Clock },
} as const;

export function StatusBadge({ status }: { status: EvaluationStatus }) {
  const s = STATUS[status];
  return (
    <Badge tone={s.tone} icon={s.icon}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

/** Outcome is information, not a verdict: neutral pill, coloured icon only. */
export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  const Icon = outcome === "win" ? TrendingUp : outcome === "loss" ? TrendingDown : outcome === "news" ? Newspaper : Minus;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap text-foreground">
      <Icon
        className={cn(
          "size-3.5",
          outcome === "win" && "text-good",
          outcome === "loss" && "text-critical",
          outcome === "news" && "text-warning-text",
          outcome === "no_trade" && "text-muted-foreground",
        )}
        aria-hidden
      />
      {OUTCOME_LABELS[outcome]}
    </span>
  );
}

/** A single SOP check: a quiet tick for a pass, a marked cross for a fail — fails are what the eye should find. */
export function CheckMark({ passed, label }: { passed: boolean; label: string }) {
  return passed ? (
    <Check className="mx-auto size-4 text-good" strokeWidth={2.25} aria-label={`${label}: pass`} />
  ) : (
    <span className="mx-auto grid size-5 place-items-center rounded-sm bg-critical-soft" aria-label={`${label}: fail`} role="img">
      <X className="size-3.5 text-critical-text" strokeWidth={2.5} aria-hidden />
    </span>
  );
}
