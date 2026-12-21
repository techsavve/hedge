"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/states";
import { errorMessage } from "@/datasource/_base/api/client";
import { toast } from "@/datasource/_base/toast";
import { usePasswordReset, type PasswordResetInfoDto } from "@/datasource/auth";
import { sentence } from "./accept-invite-form";
import { AuthHeading } from "./auth-shell";
import { PasswordChecklist, PasswordInput } from "./password-input";

type Lookup = { status: "loading" } | { status: "ready"; info: PasswordResetInfoDto } | { status: "error"; message: string };

export function ResetPasswordForm({ token }: { token: string }) {
  const { lookupPasswordReset, resetPassword } = usePasswordReset();
  const router = useRouter();
  const [lookup, setLookup] = useState<Lookup>({ status: "loading" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    lookupPasswordReset(token)
      .then((info) => live && setLookup({ status: "ready", info }))
      .catch((err) => live && setLookup({ status: "error", message: errorMessage(err) }));
    return () => {
      live = false;
    };
  }, [token, lookupPasswordReset]);

  if (lookup.status === "loading") return <LoadingState label="Checking your reset link" />;
  if (lookup.status === "error") {
    return (
      <>
        <div className="mb-6 grid size-11 place-items-center rounded-full bg-critical-soft">
          <CircleAlert className="size-5 text-critical-text" aria-hidden />
        </div>
        <AuthHeading title="This reset link can’t be used">{sentence(lookup.message)}</AuthHeading>
        <div className="flex flex-col gap-3">
          <Link href="/forgot-password" className={buttonClass({ className: "h-10 w-full" })}>
            Request a new link
          </Link>
          <Link href="/login" className={buttonClass({ variant: "secondary", className: "h-10 w-full" })}>
            Back to sign in
          </Link>
        </div>
      </>
    );
  }

  const ready = password.length >= 8 && password === confirm;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("The passwords don’t match.");
    setBusy(true);
    setError(null);
    try {
      await resetPassword(token, password);
      toast.success("Password updated. Other devices were signed out.");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading title="Choose a new password">
        For <span className="font-medium text-foreground">{lookup.info.email}</span>. Every other signed-in device will be signed out.
      </AuthHeading>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <FormError message={error} />
        <input type="email" value={lookup.info.email} autoComplete="username" readOnly hidden />
        <Field label="New password">
          <PasswordInput minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Confirm new password">
          <PasswordInput minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
        <PasswordChecklist password={password} confirm={confirm} />
        <Button type="submit" loading={busy} disabled={!ready} className="h-10 w-full">
          Update password
        </Button>
      </form>
    </>
  );
}
