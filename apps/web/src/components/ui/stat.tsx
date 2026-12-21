import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A row of headline figures in one card, split by hairlines — not a grid of separate boxes.
 * Flex-wrap + 1px gaps over the border colour: rows wrap by width and the last row stretches, so there are no holes.
 */
export function StatGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap gap-px overflow-hidden rounded-xl border bg-border shadow-card", className)}>{children}</div>;
}

export function Stat({ label, value, detail, className }: { label: string; value: ReactNode; detail?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-[10.5rem] flex-1 bg-card px-5 py-4", className)}>
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="tabular mt-1.5 text-[26px] leading-none font-semibold tracking-tight text-foreground">{value}</p>
      {detail && <div className="mt-2 truncate text-xs text-muted-foreground">{detail}</div>}
    </div>
  );
}

export type MeterTone = "primary" | "good" | "warning" | "critical";

/** A thin meter; the track is a pale step of the fill's own hue. */
export function Meter({ value, tone = "primary", label, className }: { value: number; tone?: MeterTone; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const fill = { primary: "bg-chart-1", good: "bg-good", warning: "bg-warning", critical: "bg-critical" }[tone];
  const track = { primary: "bg-accent", good: "bg-good-soft", warning: "bg-warning-soft", critical: "bg-critical-soft" }[tone];
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full", track, className)}
    >
      <div className={cn("h-full rounded-full transition-[width]", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Compliance bands used everywhere a score is coloured: ≥ 90 good, ≥ 75 watch, else breach territory. */
export const complianceTone = (n: number): MeterTone => (n >= 90 ? "good" : n >= 75 ? "warning" : "critical");
