import { cn } from "@/lib/cn";

/**
 * Tiny trend line with no axes. `domain` pins the y-scale (e.g. [0, 100] for percentages)
 * so two sparklines of the same metric are comparable; otherwise it fits the data.
 */
export function Sparkline({
  values,
  domain,
  className,
  tone = "chart-1",
  label,
}: {
  values: number[];
  domain?: [number, number];
  className?: string;
  tone?: "chart-1" | "critical";
  label: string;
}) {
  const W = 120;
  const H = 32;
  if (values.length < 2) {
    return <div className={cn("h-8 w-full rounded bg-muted/60", className)} role="img" aria-label={`${label}: not enough data for a trend`} />;
  }
  const lo = domain?.[0] ?? Math.min(...values);
  const hi = domain?.[1] ?? Math.max(...values);
  const span = hi - lo;
  // A constant series sits mid-height rather than on the floor.
  const y = (v: number) => (span ? H - 2 - ((v - lo) / span) * (H - 4) : H / 2);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, y(v)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const area = `${line}L${W},${H}L0,${H}Z`;
  const stroke = tone === "critical" ? "var(--critical)" : "var(--chart-1)";
  const last = pts.at(-1)!;
  // The SVG stretches to its box, so the end dot is HTML to stay round.
  return (
    <div className={cn("relative h-8 w-full", className)} role="img" aria-label={`${label}: ${values.length} points, latest ${values.at(-1)}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <path d={area} fill={stroke} fillOpacity={0.08} />
        <path d={line} fill="none" stroke={stroke} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span
        className="absolute size-[5px] -translate-1/2 rounded-full ring-2 ring-card"
        style={{
          left: `${(last[0] / W) * 100}%`,
          top: `${(last[1] / H) * 100}%`,
          background: stroke,
        }}
        aria-hidden
      />
    </div>
  );
}
