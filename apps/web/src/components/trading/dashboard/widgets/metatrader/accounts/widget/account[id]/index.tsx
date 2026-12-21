"use client";

import { ArrowLeft, ExternalLink, Eye, EyeOff, Pencil, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Meter, Stat, StatGroup } from "@/components/ui/stat";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useIsAdmin } from "@/datasource/auth";
import { usePilots } from "@/datasource/team";
import { useMtAccount, type MtAccountDto, type MtCredentialsDto } from "@/datasource/trading";
import { cn } from "@/lib/cn";
import { fmtDateTime, fmtMoney, fmtPct } from "@/lib/format";
import { AccountStatusBadge, drawdownTone, metricsOf, PHASE_LABEL } from "../_shared";
import { AccountFormModal } from "../list/account-form-modal";
import { EquityChart } from "./equity-chart";

/** One MetaTrader account's dashboard: performance vs the prop rules, history and how to connect. */
export function MtAccountDetail({ id }: { id: string }) {
  const isAdmin = useIsAdmin();
  const { status, data, error, reload, saveAccount, deleteAccount, revealCredentials } = useMtAccount(id);
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!data && (status === "loading" || status === "idle")) return <LoadingState label="Loading account" />;
  if (!data) return <ErrorState message={error} onRetry={reload} />;

  const a = data;
  const m = metricsOf(a);
  const floor = a.startingBalance * (1 - a.maxDrawdownPct / 100);
  const target = a.startingBalance * (1 + a.profitTargetPct / 100);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        back={
          <Link href={isAdmin ? "/metatrader" : "/dashboard"} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> {isAdmin ? "MetaTrader accounts" : "Dashboard"}
          </Link>
        }
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {a.label}
            <AccountStatusBadge status={a.status} />
          </span>
        }
        meta={
          <>
            <span>{PHASE_LABEL[a.phase]}</span>
            <span aria-hidden>·</span>
            <span>
              {a.platform} at {a.broker}
            </span>
            {isAdmin && (
              <>
                <span aria-hidden>·</span>
                <Link href={`/pilots/${a.userId}`} className="text-foreground underline-offset-4 hover:underline">
                  {a.pilotName}
                </Link>
              </>
            )}
          </>
        }
        actions={
          isAdmin && (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <Pencil aria-hidden /> Edit
              </Button>
              <Button variant="secondary" size="icon" className="size-9" onClick={() => setDeleting(true)} aria-label="Delete account" title="Delete account">
                <Trash2 className="text-critical" aria-hidden />
              </Button>
            </>
          )
        }
      />

      <StatGroup className="-mt-1">
        <Stat label="Balance" value={fmtMoney(a.balance, a.currency)} detail={`Started at ${fmtMoney(a.startingBalance, a.currency)}`} />
        <Stat label="Equity" value={fmtMoney(a.equity, a.currency)} detail={`Updated ${fmtDateTime(a.updatedAt)}`} />
        <Stat
          label="Profit"
          value={<span className={cn(m.profit >= 0 ? "text-good-text" : "text-critical-text")}>{`${m.profit >= 0 ? "+" : ""}${fmtPct(m.profitPct)}`}</span>}
          detail={fmtMoney(m.profit, a.currency)}
        />
        <Stat label="Drawdown" value={fmtPct(m.drawdownPct)} detail={`Limit ${fmtPct(a.maxDrawdownPct, 0)} · daily ${fmtPct(a.dailyDrawdownPct, 0)}`} />
      </StatGroup>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card title="Balance and equity" description="One point per recorded update">
          <EquityChart points={a.snapshots ?? []} currency={a.currency} start={a.startingBalance} floor={floor} />
        </Card>
        <div className="flex flex-col gap-5">
          <Card title="Prop rules">
            <div className="flex flex-col gap-4 text-sm">
              <div>
                <div className="mb-1.5 flex justify-between">
                  <span className="text-muted-foreground">Profit target ({fmtPct(a.profitTargetPct, 0)})</span>
                  <span className="tabular font-medium">{fmtPct(m.targetProgress, 0)}</span>
                </div>
                <Meter value={m.targetProgress} label="Progress to profit target" />
                <p className="mt-1 text-xs text-muted-foreground">Target balance {fmtMoney(target, a.currency)}</p>
              </div>
              <div>
                <div className="mb-1.5 flex justify-between">
                  <span className="text-muted-foreground">Max drawdown used</span>
                  <span className="tabular font-medium">{fmtPct(m.drawdownUsed, 0)}</span>
                </div>
                <Meter value={m.drawdownUsed} tone={drawdownTone(m.drawdownUsed)} label="Drawdown allowance used" />
                <p className="mt-1 text-xs text-muted-foreground">Equity must stay above {fmtMoney(floor, a.currency)}</p>
              </div>
            </div>
          </Card>
          <ConnectionCard account={a} reveal={() => revealCredentials(a.id)} />
          {isAdmin && <QuickUpdate account={a} onSave={(balance, equity) => saveAccount({ balance, equity }, a.id)} />}
        </div>
      </div>

      {a.notes && (
        <Card title="Desk notes">
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">{a.notes}</p>
        </Card>
      )}

      {isAdmin && <EditModal open={editing} onClose={() => setEditing(false)} account={a} save={saveAccount} />}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete ${a.label}?`}
        confirmLabel="Delete account"
        body={`The account, its stored password and its balance history are permanently deleted, and ${a.pilotName} no longer sees it. The account at ${a.broker} is not affected. This can’t be undone.`}
        onConfirm={async () => {
          if (await deleteAccount(a.id)) router.replace("/metatrader");
        }}
      />
    </div>
  );
}

function ConnectionCard({ account, reveal }: { account: MtAccountDto; reveal: () => Promise<MtCredentialsDto | undefined> }) {
  const [creds, setCreds] = useState<MtCredentialsDto | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card title="Login details" description={`Sign in to ${account.platform} with these`}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Server</dt>
        <dd className="font-mono text-[13px] break-all">{account.server}</dd>
        <dt className="text-muted-foreground">Login</dt>
        <dd className="font-mono text-[13px]">{account.login}</dd>
        <dt className="text-muted-foreground">Password</dt>
        <dd className="flex items-center gap-2">
          {!account.hasPassword ? (
            <span className="text-muted-foreground">Not stored. Ask a desk admin.</span>
          ) : creds ? (
            <>
              <span className="font-mono text-[13px] break-all">{creds.password}</span>
              <button type="button" onClick={() => setCreds(null)} className="text-muted-foreground hover:text-foreground" aria-label="Hide password">
                <EyeOff className="size-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setCreds((await reveal()) ?? null);
                setBusy(false);
              }}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
            >
              <Eye className="size-4" aria-hidden /> Reveal
            </button>
          )}
        </dd>
      </dl>
      {account.terminalUrl && (
        <a href={account.terminalUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          Open web terminal <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
    </Card>
  );
}

function QuickUpdate({ account, onSave }: { account: MtAccountDto; onSave: (balance: number, equity: number) => Promise<unknown> }) {
  const [balance, setBalance] = useState(String(account.balance));
  const [equity, setEquity] = useState(String(account.equity));
  const [busy, setBusy] = useState(false);
  const valid = Number.isFinite(Number(balance)) && Number.isFinite(Number(equity)) && balance !== "" && equity !== "";
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    await onSave(Number(balance), Number(equity));
    setBusy(false);
  }
  return (
    <Card title="Record balance" description="Adds a point to the chart">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Balance">
            <Input value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Equity">
            <Input value={equity} onChange={(e) => setEquity(e.target.value)} inputMode="decimal" />
          </Field>
        </div>
        <Button type="submit" variant="secondary" loading={busy} disabled={!valid}>
          <RefreshCw aria-hidden /> Record
        </Button>
      </form>
    </Card>
  );
}

function EditModal({ open, onClose, account, save }: { open: boolean; onClose: () => void; account: MtAccountDto; save: ReturnType<typeof useMtAccount>["saveAccount"] }) {
  const pilots = usePilots();
  return <AccountFormModal open={open} onClose={onClose} editing={account} pilots={pilots.data} onSave={(input, id) => save(input, id)} />;
}
