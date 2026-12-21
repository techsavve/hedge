"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";
import { errorMessage } from "@/datasource/_base/api/client";
import { useSession } from "@/datasource/auth";
import { AuthHeading } from "./auth-shell";
import { PasswordInput } from "./password-input";

/** Only same-site paths are followed after sign-in. */
const safeNext = (next?: string) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login({ email: email.trim(), password });
      router.replace(safeNext(next));
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading title="Sign in">Use the work email your invitation was sent to.</AuthHeading>
      {notice && <p className="mb-5 rounded-md border border-good/25 bg-good-soft px-3 py-2 text-sm text-good-text">{notice}</p>}
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate={false}>
        <FormError message={error} />
        <Field label="Work email">
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus className="h-10" placeholder="name@company.com" />
        </Field>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-[13px] font-medium text-foreground">
              Password
            </label>
            <Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email.trim())}` : ""}`} className="text-[13px] font-medium text-primary underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" loading={busy} className="h-10 w-full">
          Sign in
        </Button>
      </form>

      <div className="mt-8 border-t pt-6 text-sm text-muted-foreground">
        Received an invitation?{" "}
        <Link href="/signup" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
          Set up your account <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </>
  );
}
