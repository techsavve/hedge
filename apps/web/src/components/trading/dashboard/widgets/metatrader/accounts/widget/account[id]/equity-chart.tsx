"use client";

import { useEffect, useRef, useState } from "react";
import { fmtMoney } from "@/lib/format";
import type { MtSnapshotDto } from "@/datasource/trading";

const H = 220;
const PAD = { top: 12, right: 12, bottom: 24, left: 64 };

/**
 * Balance and equity over time on one axis (same unit), 2px lines, a crosshair
 * tooltip on hover, plus the starting balance and drawdown floor as references.
 */
export function EquityChart({ points, currency, start, floor }: { points: MtSnapshotDto[]; currency: string; start: number; floor: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (points.length < 2) {
    return (
      <div ref={ref} className="py-10 text-center text-sm text-muted-foreground">
        The chart appears once the balance has been updated at least once.
      </div>
    );
  }

  const values = points.flatMap((p) => [p.balance, p.equity]).concat(start, floor);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = (hi - lo) * 0.08 || hi * 0.01 || 1;
  lo -= pad;
  hi += pad;
  const iw = w - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * iw;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih;
  const path = (k: "balance" | "equity") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + t * (hi - lo));
  const compact = (v: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v);
  const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const h = hover !== null ? points[hover]! : null;

  function onMove(e: React.MouseEvent<SVGRectElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  }

  return (
    <div ref={ref} className="relative">
      <svg width={w} height={H} role="img" aria-label={`Balance and equity over ${points.length} updates`} className="block">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--muted-foreground)" className="tabular">
              {compact(t)}
            </text>
          </g>
        ))}
        <line x1={PAD.left} x2={w - PAD.right} y1={y(start)} y2={y(start)} stroke="var(--muted-foreground)" strokeDasharray="3 4" />
        <text x={w - PAD.right} y={y(start) - 4} textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
          Start
        </text>
        <line x1={PAD.left} x2={w - PAD.right} y1={y(floor)} y2={y(floor)} stroke="var(--critical)" strokeDasharray="3 4" />
        <text x={w - PAD.right} y={y(floor) - 4} textAnchor="end" fontSize="11" fill="var(--critical-text)">
          Max drawdown
        </text>
        <path d={path("balance")} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" />
        <path d={path("equity")} fill="none" stroke="var(--chart-2)" strokeWidth={2} strokeLinejoin="round" />
        <text x={PAD.left} y={H - 6} fontSize="11" fill="var(--muted-foreground)">
          {fmtDay(points[0]!.recordedAt)}
        </text>
        <text x={w - PAD.right} y={H - 6} fontSize="11" fill="var(--muted-foreground)" textAnchor="end">
          {fmtDay(points.at(-1)!.recordedAt)}
        </text>
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--muted-foreground)" />
            <circle cx={x(hover)} cy={y(h.balance)} r={4.5} fill="var(--chart-1)" stroke="var(--card)" strokeWidth={2} />
            <circle cx={x(hover)} cy={y(h.equity)} r={4.5} fill="var(--chart-2)" stroke="var(--card)" strokeWidth={2} />
          </g>
        )}
        <rect x={PAD.left} y={0} width={iw} height={H} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-md border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-[0_6px_16px_-6px_rgb(24_27_33/0.25)]"
          style={{ left: Math.min(x(hover) + 10, w - 170) }}
        >
          <p className="font-medium text-foreground">{new Date(h.recordedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
          <p className="tabular flex items-center gap-1.5 text-muted-foreground">
            <span className="h-0.5 w-3 bg-chart-1" aria-hidden /> Balance {fmtMoney(h.balance, currency)}
          </p>
          <p className="tabular flex items-center gap-1.5 text-muted-foreground">
            <span className="h-0.5 w-3 bg-chart-2" aria-hidden /> Equity {fmtMoney(h.equity, currency)}
          </p>
        </div>
      )}
      <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-chart-1" aria-hidden /> Balance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-chart-2" aria-hidden /> Equity
        </span>
      </div>
    </div>
  );
}
