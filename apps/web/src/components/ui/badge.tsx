import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "primary" | "good" | "warning" | "critical";

const tones: Record<BadgeTone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  primary: "border-primary/20 bg-accent text-accent-foreground",
  good: "border-good/25 bg-good-soft text-good-text",
  warning: "border-warning/35 bg-warning-soft text-warning-text",
  critical: "border-critical/25 bg-critical-soft text-critical-text",
};

/** Small status pill. A tone always comes with a label (and usually an icon) — never colour alone. */
export function Badge({ tone = "neutral", icon: Icon, children, className }: { tone?: BadgeTone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-[22px] items-center gap-1 rounded-md border px-1.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}
