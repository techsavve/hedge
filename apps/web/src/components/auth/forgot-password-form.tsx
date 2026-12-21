"use client";

import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { errorMessage } from "@/datasource/_base/api/client";
import { usePasswordReset } from "@/datasource/auth";
import { AuthHeading } from "./auth-shell";

export function ForgotPasswordForm({ initialEmail = "" }: { initialEmail?: string }) {
  const { requestPasswordReset } = usePasswordReset();
  const [email, setEmail] = useState(initialEmail);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(email.trim());
      setSentTo(email.trim());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <>
        <div className="mb-6 grid size-11 place-items-center rounded-full bg-accent">
          <MailCheck className="size-5 text-accent-foreground" aria-hidden />
        </div>
        <AuthHeading title="Check your inbox">
          If <span className="font-medium text-foreground">{sentTo}</span> belongs to an active account, we’ve sent it a link to choose a new password. The link
          expires in 1 hour and works once.
        </AuthHeading>
        <div className="flex flex-col gap-3">
          <Link href="/login" className={buttonClass({ className: "h-10 w-full" })}>
            Back to sign in
          </Link>
          <Button variant="secondary" className="h-10 w-full" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          Nothing after a few minutes? Check spam, or ask a desk administrator to send you a reset link from the Users page.
        </p>
      </>
    );
  }

  return (
    <>
      <Link href="/login" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back to sign in
      </Link>
      <AuthHeading title="Reset your password">Enter your work email and we’ll send you a link to choose a new password.</AuthHeading>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <FormError message={error} />
        <Field label="Work email">
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus className="h-10" placeholder="name@company.com" />
        </Field>
        <Button type="submit" loading={busy} className="h-10 w-full">
          Send reset link
        </Button>
      </form>
    </>
  );
}
