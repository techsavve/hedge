"use client";

import { cn } from "@/lib/cn";

/** Small tab switcher for views of the same data (chart metric, table filter). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  // Scrolls sideways instead of widening the page when the options outgrow a phone screen.
  return (
    <div role="tablist" aria-label={label} className="inline-flex h-8 max-w-full items-center overflow-x-auto rounded-md border bg-muted/60 p-0.5 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-full shrink-0 items-center gap-1.5 rounded-[5px] px-2.5 text-[13px] whitespace-nowrap transition-colors",
            o.value === value ? "bg-card font-medium text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="tabular-nums text-xs text-muted-foreground">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
