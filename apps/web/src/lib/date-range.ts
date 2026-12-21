/**
 * Reporting periods. Dates are calendar days (YYYY-MM-DD, UTC) and ranges are inclusive,
 * matching the API's `from` / `to` filters.
 */

export type RangeId = "7d" | "30d" | "90d" | "mtd" | "last-month" | "ytd" | "all" | `month:${string}`;

export interface DateRange {
  id: RangeId;
  label: string;
  from?: string;
  to?: string;
}

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const todayUtc = (now: Date) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

export const PRESETS: { id: RangeId; label: string }[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "mtd", label: "Month to date" },
  { id: "last-month", label: "Last month" },
  { id: "ytd", label: "Year to date" },
  { id: "all", label: "All time" },
];

const monthLabel = (y: number, m: number) => new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** The last `count` calendar months, newest first, as range ids. */
export function recentMonths(count = 12, now = new Date()): { id: RangeId; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    return { id: `month:${d.toISOString().slice(0, 7)}` as RangeId, label: monthLabel(d.getUTCFullYear(), d.getUTCMonth()) };
  });
}

export function resolveRange(id: RangeId, now = new Date()): DateRange {
  const today = todayUtc(now);
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const label = PRESETS.find((p) => p.id === id)?.label ?? "";
  switch (id) {
    case "7d":
      return { id, label, from: iso(today - 6 * DAY), to: iso(today) };
    case "30d":
      return { id, label, from: iso(today - 29 * DAY), to: iso(today) };
    case "90d":
      return { id, label, from: iso(today - 89 * DAY), to: iso(today) };
    case "mtd":
      return { id, label, from: iso(Date.UTC(y, m, 1)), to: iso(today) };
    case "last-month":
      return { id, label: monthLabel(y, m - 1), from: iso(Date.UTC(y, m - 1, 1)), to: iso(Date.UTC(y, m, 0)) };
    case "ytd":
      return { id, label, from: iso(Date.UTC(y, 0, 1)), to: iso(today) };
    case "all":
      return { id, label };
    default: {
      const [yy, mm] = id.slice(6).split("-").map(Number) as [number, number];
      return { id, label: monthLabel(yy, mm - 1), from: iso(Date.UTC(yy, mm - 1, 1)), to: iso(Date.UTC(yy, mm, 0)) };
    }
  }
}

const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "2 Sep 2026 – 30 Nov 2026", or "All dates". */
export const describeRange = (r: DateRange) => (r.from && r.to ? `${short(r.from)} – ${short(r.to)}` : "All dates");
