import Link from "next/link";
import { Meter } from "@/components/ui/stat";
import type { MtAccountDto } from "@/datasource/trading";
import { cn } from "@/lib/cn";
import { fmtMoney, fmtPct } from "@/lib/format";
import { AccountStatusBadge, drawdownTone, metricsOf, PHASE_LABEL } from "../_shared";

/** Summary of one account; the whole card opens its dashboard. */
export function AccountCard({ account, showPilot }: { account: MtAccountDto; showPilot: boolean }) {
  const m = metricsOf(account);
  return (
    <Link
      href={`/metatrader/${account.id}`}
      className="flex flex-col rounded-xl border bg-card shadow-card transition-colors hover:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight text-foreground">{account.label}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {showPilot ? `${account.pilotName} · ` : ""}
            {PHASE_LABEL[account.phase]}
          </p>
        </div>
        <AccountStatusBadge status={account.status} />
      </div>

      <div className="px-5 pt-4">
        <p className="tabular text-2xl font-semibold tracking-tight text-foreground">{fmtMoney(account.balance, account.currency)}</p>
        <p className="tabular mt-1 text-xs text-muted-foreground">
          Equity {fmtMoney(account.equity, account.currency)} ·{" "}
          <span className={cn("font-medium", m.profitPct >= 0 ? "text-good-text" : "text-critical-text")}>
            {m.profitPct >= 0 ? "+" : ""}
            {fmtPct(m.profitPct)}
          </span>
        </p>
      </div>

      <dl className="mt-4 grid gap-3 border-t px-5 py-4 text-xs">
        <div>
          <div className="mb-1.5 flex justify-between gap-2">
            <dt className="text-muted-foreground">Target {fmtPct(account.profitTargetPct, 0)}</dt>
            <dd className="tabular text-foreground">{fmtPct(m.targetProgress, 0)}</dd>
          </div>
          <Meter value={m.targetProgress} label="Progress to profit target" />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between gap-2">
            <dt className="text-muted-foreground">Drawdown limit {fmtPct(account.maxDrawdownPct, 0)}</dt>
            <dd className="tabular text-foreground">{fmtPct(m.drawdownUsed, 0)} used</dd>
          </div>
          <Meter value={m.drawdownUsed} tone={drawdownTone(m.drawdownUsed)} label="Drawdown allowance used" />
        </div>
      </dl>

      <p className="mt-auto truncate border-t bg-muted/50 px-5 py-2.5 font-mono text-[11px] text-muted-foreground">
        {account.platform} · {account.broker} · {account.login}
      </p>
    </Link>
  );
}
