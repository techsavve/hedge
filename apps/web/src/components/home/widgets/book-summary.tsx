"use client";

import { accountMetrics } from "@hedge/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Meter } from "@/components/ui/stat";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { useMtAccounts, type MtAccountDto } from "@/datasource/trading";
import { cn } from "@/lib/cn";
import { fmtMoney, fmtPct } from "@/lib/format";
import { drawdownTone } from "@/components/trading/dashboard/widgets/metatrader/accounts/widget/_shared";

const STATUS_ORDER = ["active", "passed", "paused", "failed"] as const;
const STATUS_FILL = { active: "bg-chart-1", passed: "bg-good", paused: "bg-chart-neutral", failed: "bg-critical" } as const;
const STATUS_LABEL = { active: "Active", passed: "Passed", paused: "Paused", failed: "Failed" } as const;

/** The desk's MetaTrader book: capital under management, P/L vs start, status mix, and who's closest to the limit. */
export function BookSummary({ pilotId }: { pilotId?: string }) {
  const list = useMtAccounts(pilotId);
  return (
    <Card
      title="MetaTrader book"
      action={
        <Link href="/metatrader" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline">
          All accounts <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {list.status === "loading" && !list.data.length ? (
        <LoadingState />
      ) : list.data.length === 0 ? (
        <EmptyState title="No accounts yet" body="Accounts added on the MetaTrader page show up here." />
      ) : (
        <Book accounts={list.data} />
      )}
    </Card>
  );
}

function Book({ accounts }: { accounts: MtAccountDto[] }) {
  // Accounts can be in different currencies; headline the most common one and say so if others exist.
  const byCcy = new Map<string, MtAccountDto[]>();
  for (const a of accounts) byCcy.set(a.currency, [...(byCcy.get(a.currency) ?? []), a]);
  const [ccy, main] = [...byCcy.entries()].sort((a, b) => b[1].length - a[1].length)[0]!;
  const equity = main.reduce((s, a) => s + a.equity, 0);
  const start = main.reduce((s, a) => s + a.startingBalance, 0);
  const pnl = equity - start;
  const counts = STATUS_ORDER.map((s) => ({ s, n: accounts.filter((a) => a.status === s).length })).filter((c) => c.n);
  const risk = accounts
    .filter((a) => a.status === "active")
    .map((a) => ({ a, m: accountMetrics(a) }))
    .sort((x, y) => y.m.drawdownUsed - x.m.drawdownUsed)
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Equity ({ccy})</p>
          <p className="tabular mt-1 text-xl font-semibold tracking-tight">{fmtMoney(equity, ccy)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">P/L vs starting balance</p>
          <p className={cn("tabular mt-1 text-xl font-semibold tracking-tight", pnl >= 0 ? "text-good-text" : "text-critical-text")}>
            {pnl >= 0 ? "+" : "−"}
            {fmtMoney(Math.abs(pnl), ccy)}
          </p>
        </div>
      </div>
      {byCcy.size > 1 && <p className="-mt-3 text-xs text-muted-foreground">{accounts.length - main.length} account(s) in other currencies not included.</p>}

      <div>
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={counts.map((c) => `${c.n} ${STATUS_LABEL[c.s]}`).join(", ")}>
          {counts.map((c) => (
            <span key={c.s} className={cn("h-full first:rounded-l-full last:rounded-r-full", STATUS_FILL[c.s])} style={{ width: `${(c.n / accounts.length) * 100}%` }} />
          ))}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {counts.map((c) => (
            <li key={c.s} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", STATUS_FILL[c.s])} aria-hidden />
              {STATUS_LABEL[c.s]} <span className="tabular font-medium text-foreground">{c.n}</span>
            </li>
          ))}
        </ul>
      </div>

      {risk.length > 0 && (
        <div>
          <p className="mb-2.5 text-xs font-medium text-muted-foreground">Closest to drawdown limit</p>
          <ul className="flex flex-col gap-3">
            {risk.map(({ a, m }) => (
              <li key={a.id}>
                <Link href={`/metatrader/${a.id}`} className="group block">
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
                    <span className="truncate group-hover:text-primary">
                      {a.label} <span className="text-muted-foreground">· {a.pilotName}</span>
                    </span>
                    <span className="tabular shrink-0 text-muted-foreground">{fmtPct(m.drawdownUsed, 0)} used</span>
                  </div>
                  <Meter value={m.drawdownUsed} tone={drawdownTone(m.drawdownUsed)} label={`${a.label} drawdown allowance used`} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
