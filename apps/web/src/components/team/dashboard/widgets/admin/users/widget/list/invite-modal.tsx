"use client";

import { Check, Copy, MailCheck, MailWarning } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/field";
import { errorMessage } from "@/datasource/_base/api/client";
import type { InviteResultDto, InviteUserInput } from "@/datasource/team";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" aria-label="Invite link" />
      <Button
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

/** Shows what happened to an invite: emailed, or only a link to share by hand. */
export function InviteResult({ result }: { result: InviteResultDto }) {
  return (
    <div className="flex flex-col gap-3">
      <div className={`flex items-start gap-2.5 rounded-md px-3 py-2.5 text-sm ${result.emailSent ? "border border-good/25 bg-good-soft text-good-text" : "border border-warning/35 bg-warning-soft text-warning-text"}`}>
        {result.emailSent ? <MailCheck className="mt-0.5 size-4 shrink-0" /> : <MailWarning className="mt-0.5 size-4 shrink-0" />}
        <p>
          {result.emailSent
            ? `Invite emailed to ${result.user.email}.`
            : `Email isn’t configured, so nothing was sent. Share this link with ${result.user.name} directly.`}
        </p>
      </div>
      <Field label="Invite link" hint="Works once. Anyone with the link can set this account’s password, so share it privately.">
        <CopyLink url={result.inviteUrl} />
      </Field>
    </div>
  );
}

export function InviteModal({ open, onClose, onInvite }: { open: boolean; onClose: () => void; onInvite: (input: InviteUserInput) => Promise<InviteResultDto> }) {
  const [form, setForm] = useState<InviteUserInput>({ email: "", name: "", role: "pilot", accountCode: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResultDto | null>(null);

  useEffect(() => {
    if (open) {
      setForm({ email: "", name: "", role: "pilot", accountCode: "" });
      setError(null);
      setResult(null);
    }
  }, [open]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      setResult(await onInvite({ ...form, accountCode: form.role === "pilot" ? form.accountCode || null : null }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={result ? "Invite sent" : "Invite someone"}
      description={result ? undefined : "They’ll get an email with a link to set their password."}
      footer={
        result ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} loading={busy} disabled={!form.email || !form.name}>
              Send invite
            </Button>
          </>
        )
      }
    >
      {result ? (
        <InviteResult result={result} />
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <FormError message={error} />
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "pilot" })}>
              <option value="pilot">Pilot — sees their own evaluations and MetaTrader accounts</option>
              <option value="admin">Admin — manages users, evaluations and accounts</option>
            </Select>
          </Field>
          <Field label="Full name">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} autoFocus />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          {form.role === "pilot" && (
            <Field label="Account ID (optional)" hint="Leave empty to use the next free ID, e.g. CIS-P05.">
              <Input value={form.accountCode ?? ""} onChange={(e) => setForm({ ...form, accountCode: e.target.value })} maxLength={32} placeholder="CIS-P05" />
            </Field>
          )}
          <button type="submit" hidden />
        </form>
      )}
    </Dialog>
  );
}
