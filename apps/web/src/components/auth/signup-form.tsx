"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { AuthHeading } from "./auth-shell";

const TOKEN = /^[A-Za-z0-9_-]{20,100}$/;

/** Accepts the full invite link or just the code at the end of it. */
export function tokenFromInvite(value: string): string | null {
  const v = value.trim();
  const fromUrl = v.match(/\/invite\/([A-Za-z0-9_-]+)/)?.[1];
  const token = fromUrl ?? v;
  return TOKEN.test(token) ? token : null;
}

/** Sign-up is invite-only: this page turns a pasted invite link or code into the account setup page. */
export function SignupForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const token = tokenFromInvite(value);
    if (!token) return setError("That doesn’t look like an invite link. Paste the whole link from your invitation email.");
    router.push(`/invite/${token}`);
  }

  return (
    <>
      <AuthHeading title="Create your account">Accounts are created from an invitation. Paste the link from your invitation email to continue.</AuthHeading>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <FormError message={error} />
        <Field label="Invitation link or code">
          <Input
            value={value}
            onChange={(e) => (setValue(e.target.value), setError(null))}
            placeholder="https://…/invite/…"
            autoFocus
            required
            className="h-10 font-mono text-[13px]"
            spellCheck={false}
            autoComplete="off"
          />
        </Field>
        <Button type="submit" className="h-10 w-full" disabled={!value.trim()}>
          Continue
        </Button>
      </form>

      <div className="mt-6 flex gap-3 rounded-lg border bg-muted/40 p-3.5 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-chart-1" aria-hidden />
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">No invitation yet?</span> Ask a desk administrator to invite your work email. Invitations expire after 7 days and can be re-sent.
        </p>
      </div>

      <div className="mt-8 border-t pt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </div>
    </>
  );
}
