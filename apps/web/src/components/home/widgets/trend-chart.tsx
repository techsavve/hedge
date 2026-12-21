"use client";

import { useEffect, useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import type { DailyComplianceDto } from "@/datasource/sop";
import { fmtDate, fmtPct } from "@/lib/format";

type View = "compliance" | "outcomes";
const H = 260;
const PAD = { top: 12, right: 12, bottom: 28, left: 40 };

/**
 * Daily trend for the period. "Compliance" draws the average score as a line with the 75% / 90% bands;
 * "Outcomes" stacks compliant, breached and news-day sessions per day. Hover or focus reads a day.
 */
export function TrendChart({ days }: { days: DailyComplianceDto[] }) {
  const [view, setView] = useState<View>("compliance");
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  // A callback ref, so the observer re-attaches when the chart comes back from the table view.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    if (!box) return;
    const measure = (width: number) => setW(Math.max(280, Math.floor(width)));
    measure(box.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => measure(e!.contentRect.width));
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);

  const n = days.length;
  const innerW = w - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const step = n ? innerW / n : innerW;
  const cx = (i: number) => PAD.left + step * (i + 0.5);
  const maxSessions = Math.max(1, ...days.map((d) => d.sessions));
  const yPct = (v: number) => PAD.top + innerH - (v / 100) * innerH;
  const yCount = (v: number) => PAD.top + innerH - (v / maxSessions) * innerH;
  const ticks = view === "compliance" ? [0, 25, 50, 75, 100] : niceTicks(maxSessions);

  // Line through traded days only; news-only days break nothing, they just aren't scored.
  const traded = days.map((d, i) => ({ d, i })).filter(({ d }) => d.sessions > d.pending);
  const line = traded.map(({ d, i }, k) => `${k ? "L" : "M"}${cx(i).toFixed(1)},${yPct(d.compliance).toFixed(1)}`).join("");
  const area = traded.length > 1 ? `${line}L${cx(traded.at(-1)!.i)},${yPct(0)}L${cx(traded[0]!.i)},${yPct(0)}Z` : "";
  const barW = Math.max(2, Math.min(22, step - 4));

  const labelIdx = n <= 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];
  const h = hover !== null ? days[hover] : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Chart metric"
          value={view}
          onChange={(v) => (setView(v), setHover(null))}
          options={[
            { value: "compliance", label: "Compliance" },
            { value: "outcomes", label: "Session outcomes" },
          ]}
        />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {view === "compliance" ? (
            <>
              <Legend swatch="h-0.5 w-3.5 bg-chart-1" label="Avg. score" />
              <Legend swatch="h-0 w-3.5 border-t border-dashed border-muted-foreground" label="75% / 90% bands" />
            </>
          ) : (
            <>
              <Legend swatch="size-2.5 rounded-sm bg-chart-1" label="Compliant" />
              <Legend swatch="size-2.5 rounded-sm bg-critical/80" label="Breach" />
              <Legend swatch="size-2.5 rounded-sm bg-chart-neutral" label="News day" />
            </>
          )}
          <button type="button" onClick={() => setTable((t) => !t)} className="font-medium underline-offset-4 hover:text-foreground hover:underline">
            {table ? "View chart" : "View table"}
          </button>
        </div>
      </div>

      {table ? (
        <div className="max-h-[260px] overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Day</th>
                <th className="px-3 py-2 text-right font-medium">Avg. score</th>
                <th className="px-3 py-2 text-right font-medium">Compliant</th>
                <th className="px-3 py-2 text-right font-medium">Breach</th>
                <th className="px-3 py-2 text-right font-medium">News</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {days.map((d) => (
                <tr key={d.date} className="border-t">
                  <td className="px-3 py-1.5">{fmtDate(d.date)}</td>
                  <td className="px-3 py-1.5 text-right">{d.sessions > d.pending ? fmtPct(d.compliance) : "—"}</td>
                  <td className="px-3 py-1.5 text-right">{d.compliant}</td>
                  <td className="px-3 py-1.5 text-right">{d.breaches}</td>
                  <td className="px-3 py-1.5 text-right">{d.pending}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={setBox} className="relative min-w-0" style={{ minHeight: H }} onMouseLeave={() => setHover(null)}>
          {w > 0 && (
            <svg width={w} height={H} className="block" role="img" aria-label={view === "compliance" ? "Average compliance per day" : "Session outcomes per day"}>
              {ticks.map((t) => {
                const y = view === "compliance" ? yPct(t) : yCount(t);
                return (
                  <g key={t}>
                    <line x1={PAD.left} x2={w - PAD.right} y1={y} y2={y} stroke="var(--border)" strokeDasharray={t === 0 ? undefined : "2 4"} />
                    <text x={PAD.left - 8} y={y} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--muted-foreground)" className="tabular">
                      {view === "compliance" ? `${t}%` : t}
                    </text>
                  </g>
                );
              })}

              {view === "compliance" ? (
                <>
                  {[75, 90].map((b) => (
                    <g key={b}>
                      <line x1={PAD.left} x2={w - PAD.right} y1={yPct(b)} y2={yPct(b)} stroke="var(--muted-foreground)" strokeOpacity={0.55} strokeDasharray="4 4" />
                    </g>
                  ))}
                  {days.map((d, i) =>
                    d.sessions === d.pending ? <rect key={d.date} x={cx(i) - 3} y={yPct(0) - 6} width={6} height={6} rx={1.5} fill="var(--chart-neutral)" /> : null,
                  )}
                  {area && <path d={area} fill="var(--chart-1)" fillOpacity={0.07} />}
                  <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                  {traded.map(({ d, i }) => (
                    <circle
                      key={d.date}
                      cx={cx(i)}
                      cy={yPct(d.compliance)}
                      r={hover === i ? 4.5 : 2.5}
                      fill="var(--chart-1)"
                      stroke="var(--card)"
                      strokeWidth={hover === i ? 2 : 0}
                    />
                  ))}
                </>
              ) : (
                days.map((d, i) => {
                  const segs = [
                    { v: d.compliant, fill: "var(--chart-1)" },
                    { v: d.breaches, fill: "var(--critical)", op: 0.8 },
                    { v: d.pending, fill: "var(--chart-neutral)" },
                  ];
                  let acc = 0;
                  return (
                    <g key={d.date} opacity={hover !== null && hover !== i ? 0.45 : 1}>
                      {segs.map((s, k) => {
                        if (!s.v) return null;
                        const y0 = yCount(acc);
                        acc += s.v;
                        const y1 = yCount(acc);
                        return <rect key={k} x={cx(i) - barW / 2} y={y1 + 1} width={barW} height={Math.max(0, y0 - y1 - 1)} rx={2} fill={s.fill} fillOpacity={s.op ?? 1} />;
                      })}
                    </g>
                  );
                })
              )}

              {h && hover !== null && <line x1={cx(hover)} x2={cx(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--muted-foreground)" strokeOpacity={0.4} />}

              {labelIdx.map((i) =>
                days[i] ? (
                  <text key={i} x={cx(i)} y={H - 8} fontSize="11" fill="var(--muted-foreground)" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>
                    {fmtDate(days[i]!.date)}
                  </text>
                ) : null,
              )}

              {days.map((d, i) => (
                <rect
                  key={d.date}
                  x={PAD.left + step * i}
                  y={PAD.top}
                  width={step}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${fmtDate(d.date)}: ${d.sessions > d.pending ? `${fmtPct(d.compliance)} average` : "news day"}, ${d.compliant} compliant, ${d.breaches} breach, ${d.pending} news`}
                  className="outline-none focus-visible:fill-[var(--accent)] focus-visible:[fill-opacity:0.5]"
                />
              ))}
            </svg>
          )}

          {h && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 w-44 rounded-lg border bg-popover p-3 text-xs shadow-[0_8px_20px_-8px_rgb(24_27_33/0.3)]"
              style={{
                left: Math.min(Math.max(cx(hover) - 88, 0), w - 176),
                top: 0,
              }}
            >
              <p className="font-medium text-foreground">{fmtDate(h.date)}</p>
              <dl className="tabular mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-muted-foreground">
                <dt>Avg. score</dt>
                <dd className="text-right font-medium text-foreground">{h.sessions > h.pending ? fmtPct(h.compliance) : "Not scored"}</dd>
                <dt>Compliant</dt>
                <dd className="text-right text-foreground">{h.compliant}</dd>
                <dt>Breach</dt>
                <dd className="text-right text-foreground">{h.breaches}</dd>
                <dt>News day</dt>
                <dd className="text-right text-foreground">{h.pending}</dd>
              </dl>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={swatch} aria-hidden />
      {label}
    </span>
  );
}

function niceTicks(max: number): number[] {
  const step = max <= 4 ? 1 : max <= 10 ? 2 : Math.ceil(max / 4);
  const out: number[] = [];
  for (let t = 0; t <= max; t += step) out.push(t);
  return out;
}
