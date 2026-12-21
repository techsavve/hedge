"use client";

import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { describeRange, PRESETS, recentMonths, resolveRange, type RangeId } from "@/lib/date-range";
import { cn } from "@/lib/cn";
import { Popover } from "./popover";

/** Reporting period control: quick presets on the left, calendar months on the right. */
export function DateRangePicker({ value, onChange, align = "end" }: { value: RangeId; onChange: (id: RangeId) => void; align?: "start" | "end" }) {
  const range = resolveRange(value);
  const months = recentMonths(12);
  return (
    <Popover
      align={align}
      className="w-[min(30rem,calc(100vw-2rem))]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="flex h-9 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm shadow-card transition-colors hover:bg-muted"
        >
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
          <span className="font-medium text-foreground">{range.label}</span>
          <span className="hidden text-muted-foreground md:inline">{describeRange(range)}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </button>
      )}
    >
      {(close) => {
        const pick = (id: RangeId) => (onChange(id), close());
        const Option = ({ id, label }: { id: RangeId; label: string }) => (
          <li>
            <button
              type="button"
              onClick={() => pick(id)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                id === value ? "bg-accent font-medium text-accent-foreground" : "text-foreground hover:bg-muted",
              )}
            >
              {label}
              {id === value && <Check className="size-3.5" aria-hidden />}
            </button>
          </li>
        );
        return (
          <div className="grid grid-cols-2 divide-x">
            <div className="p-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Quick ranges</p>
              <ul>{PRESETS.map((p) => <Option key={p.id} {...p} />)}</ul>
            </div>
            <div className="p-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Months</p>
              <ul className="max-h-72 overflow-y-auto">{months.map((m) => <Option key={m.id} {...m} />)}</ul>
            </div>
          </div>
        );
      }}
    </Popover>
  );
}
