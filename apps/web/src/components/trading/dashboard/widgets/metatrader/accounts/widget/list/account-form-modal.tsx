"use client";

import { ACCOUNT_PHASES, ACCOUNT_STATUSES, PLATFORMS } from "@hedge/shared";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import type { MtAccountDto, MtAccountInput } from "@/datasource/trading";
import type { UserDto } from "@/datasource/team";
import { PHASE_LABEL } from "../_shared";

type Form = Omit<MtAccountInput, "startingBalance" | "balance" | "equity" | "profitTargetPct" | "maxDrawdownPct" | "dailyDrawdownPct"> & {
  startingBalance: string;
  balance: string;
  equity: string;
  profitTargetPct: string;
  maxDrawdownPct: string;
  dailyDrawdownPct: string;
};

const blank = (userId: string): Form => ({
  userId,
  label: "",
  platform: "MT5",
  broker: "",
  server: "",
  login: "",
  password: "",
  phase: "evaluation",
  status: "active",
  currency: "USD",
  startingBalance: "100000",
  balance: "",
  equity: "",
  profitTargetPct: "8",
  maxDrawdownPct: "10",
  dailyDrawdownPct: "5",
  terminalUrl: "",
  notes: "",
});

/** Admin: set up (or edit) the MetaTrader account a pilot trades on. */
export function AccountFormModal({
  open,
  onClose,
  editing,
  pilots,
  defaultPilotId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  editing: MtAccountDto | null;
  pilots: UserDto[];
  defaultPilotId?: string;
  onSave: (input: Partial<MtAccountInput>, id?: string) => Promise<unknown>;
}) {
  const [f, setF] = useState<Form>(blank(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setF({
        ...editing,
        password: "",
        startingBalance: String(editing.startingBalance),
        balance: String(editing.balance),
        equity: String(editing.equity),
        profitTargetPct: String(editing.profitTargetPct),
        maxDrawdownPct: String(editing.maxDrawdownPct),
        dailyDrawdownPct: String(editing.dailyDrawdownPct),
        terminalUrl: editing.terminalUrl ?? "",
        notes: editing.notes ?? "",
      });
    } else setF(blank(defaultPilotId ?? pilots[0]?.id ?? ""));
  }, [open, editing, pilots, defaultPilotId]);

  async function submit() {
    const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
    for (const [k, label] of [["startingBalance", "Starting balance"], ["profitTargetPct", "Profit target"], ["maxDrawdownPct", "Max drawdown"], ["dailyDrawdownPct", "Daily drawdown"]] as const) {
      if (!Number.isFinite(Number(f[k])) || f[k].trim() === "") return setError(`${label} must be a number.`);
    }
    if (!f.userId) return setError("Pick a pilot.");
    const input: Partial<MtAccountInput> = {
      userId: f.userId,
      label: f.label.trim(),
      platform: f.platform,
      broker: f.broker.trim(),
      server: f.server.trim(),
      login: f.login.trim(),
      phase: f.phase,
      status: f.status,
      currency: f.currency.trim().toUpperCase(),
      startingBalance: Number(f.startingBalance),
      balance: num(f.balance),
      equity: num(f.equity),
      profitTargetPct: Number(f.profitTargetPct),
      maxDrawdownPct: Number(f.maxDrawdownPct),
      dailyDrawdownPct: Number(f.dailyDrawdownPct),
      terminalUrl: f.terminalUrl?.trim() || null,
      notes: f.notes?.trim() || null,
    };
    // Editing: an empty password field keeps the stored one.
    if (f.password) input.password = f.password;
    else if (!editing) input.password = null;
    setBusy(true);
    setError(null);
    const saved = await onSave(input, editing?.id);
    setBusy(false);
    if (saved) onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title={editing ? "Edit MetaTrader account" : "New MetaTrader account"}
      description="The pilot sees this account on their dashboard. The password is stored encrypted."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!f.label || !f.broker || !f.server || !f.login}>
            {editing ? "Save changes" : "Create account"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <FormError message={error} />
        <section className="grid gap-3 sm:grid-cols-2">
          <Field label="Pilot">
            <Select value={f.userId} onChange={(e) => set("userId", e.target.value)}>
              {pilots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.accountCode ? ` (${p.accountCode})` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Account name">
            <Input value={f.label} onChange={(e) => set("label", e.target.value)} placeholder="100K Challenge" maxLength={80} />
          </Field>
        </section>

        <fieldset className="grid gap-3 sm:grid-cols-4">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Connection</legend>
          <Field label="Platform">
            <Select value={f.platform} onChange={(e) => set("platform", e.target.value as Form["platform"])}>
              {PLATFORMS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Broker">
            <Input value={f.broker} onChange={(e) => set("broker", e.target.value)} maxLength={80} />
          </Field>
          <Field label="Server" className="sm:col-span-2">
            <Input value={f.server} onChange={(e) => set("server", e.target.value)} placeholder="Broker-Server-01" maxLength={120} />
          </Field>
          <Field label="Login">
            <Input value={f.login} onChange={(e) => set("login", e.target.value)} inputMode="numeric" maxLength={40} />
          </Field>
          <Field label="Password" hint={editing?.hasPassword ? "Leave empty to keep the current one." : "Optional."} className="sm:col-span-2">
            <Input type="password" value={f.password ?? ""} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" maxLength={200} />
          </Field>
          <Field label="Web terminal link" hint="Optional https:// link." className="sm:col-span-1">
            <Input value={f.terminalUrl ?? ""} onChange={(e) => set("terminalUrl", e.target.value)} placeholder="https://" />
          </Field>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-4">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Rules &amp; balance</legend>
          <Field label="Phase">
            <Select value={f.phase} onChange={(e) => set("phase", e.target.value as Form["phase"])}>
              {ACCOUNT_PHASES.map((p) => (
                <option key={p} value={p}>
                  {PHASE_LABEL[p]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => set("status", e.target.value as Form["status"])}>
              {ACCOUNT_STATUSES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Currency">
            <Input value={f.currency} onChange={(e) => set("currency", e.target.value)} maxLength={3} />
          </Field>
          <Field label="Starting balance">
            <Input value={f.startingBalance} onChange={(e) => set("startingBalance", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Current balance" hint={editing ? undefined : "Defaults to starting balance."}>
            <Input value={f.balance} onChange={(e) => set("balance", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Current equity" hint={editing ? undefined : "Defaults to balance."}>
            <Input value={f.equity} onChange={(e) => set("equity", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Profit target %">
            <Input value={f.profitTargetPct} onChange={(e) => set("profitTargetPct", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Max drawdown %">
            <Input value={f.maxDrawdownPct} onChange={(e) => set("maxDrawdownPct", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Daily drawdown %">
            <Input value={f.dailyDrawdownPct} onChange={(e) => set("dailyDrawdownPct", e.target.value)} inputMode="decimal" />
          </Field>
        </fieldset>

        <Field label="Notes for the pilot (optional)">
          <Textarea value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} />
        </Field>
      </div>
    </Dialog>
  );
}
