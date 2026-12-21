import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Change versus the comparison period. `goodWhen` says which direction is good, so "breaches up" is red.
 * `unit` "pp" shows percentage points (for rates); "%" shows relative change (for counts).
 */
export function Delta({ current, previous, unit, goodWhen = "up" }: { current: number | null; previous: number | null | undefined; unit: "pp" | "%"; goodWhen?: "up" | "down" }) {
  if (current === null || previous === null || previous === undefined) {
    return <span className="text-xs text-muted-foreground">No prior data</span>;
  }
  const diff = unit === "pp" ? current - previous : previous === 0 ? null : ((current - previous) / previous) * 100;
  if (diff === null) return <span className="text-xs text-muted-foreground">No prior data</span>;
  const flat = Math.abs(diff) < 0.05;
  const up = diff > 0;
  const good = flat ? null : up === (goodWhen === "up");
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums",
        good === null ? "bg-muted text-muted-foreground" : good ? "bg-good-soft text-good-text" : "bg-critical-soft text-critical-text",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {flat ? "0" : `${up ? "+" : "−"}${Math.abs(diff).toFixed(1)}`}
      {unit === "pp" ? " pp" : "%"}
    </span>
  );
}
