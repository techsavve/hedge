"use client";

import { CheckCircle2, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/states";
import { errorMessage } from "@/datasource/_base/api/client";
import { useInvite } from "@/datasource/auth";
import { fmtDateTime } from "@/lib/format";
import { AuthHeading } from "./auth-shell";
import { PasswordChecklist, PasswordInput } from "./password-input";

export function AcceptInviteForm({ token }: { token: string }) {
  const { invite, loadInvite, acceptInvite } = useInvite();
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadInvite(token);
  }, [token, loadInvite]);
  useEffect(() => {
    if (invite.info) setName(invite.info.name);
  }, [invite.info]);

  if (invite.status === "idle" || invite.status === "loading") return <LoadingState label="Checking your invitation" />;
  if (invite.status === "error" || !invite.info) {
    return (
      <>
        <div className="mb-6 grid size-11 place-items-center rounded-full bg-critical-soft">
          <CircleAlert className="size-5 text-critical-text" aria-hidden />
        </div>
        <AuthHeading title="This invitation can’t be used">{sentence(invite.error)}</AuthHeading>
        <div className="flex flex-col gap-3">
          <Link href="/login" className={buttonClass({ className: "h-10 w-full" })}>
            Go to sign in
          </Link>
          <Link href="/signup" className={buttonClass({ variant: "secondary", className: "h-10 w-full" })}>
            Use a different invitation
          </Link>
        </div>
      </>
    );
  }

  const info = invite.info;
  const ready = password.length >= 8 && password === confirm && name.trim().length > 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("The passwords don’t match.");
    setBusy(true);
    setError(null);
    try {
      await acceptInvite(token, { password, name: name.trim() || undefined });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading title="Set up your account">Choose a password to finish joining the CIS Holdings prop desk.</AuthHeading>

      <div className="mb-6 flex items-start gap-3 rounded-lg border bg-muted/40 p-3.5">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good" aria-hidden />
        <div className="min-w-0 flex-1 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium text-foreground">{info.email}</span>
            <Badge tone="primary">{info.role === "admin" ? "Admin" : "Pilot"}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">Invitation verified · expires {fmtDateTime(info.expiresAt)}</p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <FormError message={error} />
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="name" className="h-10" />
        </Field>
        <input type="email" value={info.email} autoComplete="username" readOnly hidden />
        <Field label="Password">
          <PasswordInput minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Confirm password">
          <PasswordInput minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
        <PasswordChecklist password={password} confirm={confirm} />
        <Button type="submit" loading={busy} disabled={!ready} className="h-10 w-full">
          Create account
        </Button>
      </form>
    </>
  );
}

/** API messages are lower-case fragments; show them as a sentence. */
export const sentence = (s: string | null | undefined) => {
  const t = (s ?? "Something went wrong.").trim();
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? "" : ".");
};
