"use client";

import { useState } from "react";
import type { RuleBreachDto } from "@/datasource/sop";
import { cn } from "@/lib/cn";

/** Which SOP rules fail most (news days excluded). Sorted bars, count at the end; unbroken rules are folded into one line. */
export function RuleFailures({ rules }: { rules: RuleBreachDto[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const failing = rules.filter((r) => r.failures > 0).sort((a, b) => b.failures - a.failures);
  const clean = rules.length - failing.length;
  const max = Math.max(1, ...failing.map((r) => r.failures));

  if (failing.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Every rule was followed in this period.</p>;
  }
  return (
    <div>
      <ul className="flex flex-col gap-2.5">
        {failing.map((r) => (
          <li
            key={r.key}
            className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_2rem] items-center gap-3 text-[13px]"
            onMouseEnter={() => setHover(r.key)}
            onMouseLeave={() => setHover(null)}
            title={`${r.label}: failed ${r.failures} time${r.failures === 1 ? "" : "s"}`}
          >
            <span className="truncate text-foreground">{r.label}</span>
            <span className="h-2.5">
              <span
                className={cn("block h-full rounded-r-[4px] bg-chart-1 transition-opacity", hover && hover !== r.key && "opacity-40")}
                style={{ width: `${(r.failures / max) * 100}%`, minWidth: 3 }}
              />
            </span>
            <span className="tabular text-right font-medium text-foreground">{r.failures}</span>
          </li>
        ))}
      </ul>
      {clean > 0 && (
        <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
          {clean} other rule{clean === 1 ? "" : "s"} never failed.
        </p>
      )}
    </div>
  );
}
