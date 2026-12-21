"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import { useState, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";

/** Password field with a show/hide toggle and a caps-lock warning. */
export function PasswordInput({ className, onKeyDown, onKeyUp, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const track = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  return (
    <div>
      <div className="relative">
        <Input
          {...rest}
          type={visible ? "text" : "password"}
          className={cn("h-10 pr-10", className)}
          onKeyDown={(e) => (track(e), onKeyDown?.(e))}
          onKeyUp={(e) => (track(e), onKeyUp?.(e))}
          spellCheck={false}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {caps && <p className="mt-1.5 text-xs font-medium text-warning-text">Caps Lock is on</p>}
    </div>
  );
}

/** 0–4 from length and character variety. Guidance only — the API enforces the 8-character minimum. */
export function passwordScore(pw: string): number {
  if (pw.length < 8) return pw.length ? 1 : 0;
  let score = 1;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

const LEVELS = ["", "Too short", "Fair", "Good", "Strong"] as const;
const FILL = ["", "bg-critical", "bg-warning", "bg-chart-1", "bg-good"] as const;

/** Strength meter + the rules the new password has to meet. */
export function PasswordChecklist({ password, confirm }: { password: string; confirm?: string }) {
  const score = passwordScore(password);
  const rules = [
    { ok: password.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Za-z]/.test(password) && /[\d\W_]/.test(password), label: "Letters plus a number or symbol (recommended)" },
    ...(confirm !== undefined ? [{ ok: password.length > 0 && password === confirm, label: "Both passwords match" }] : []),
  ];
  return (
    <div className="rounded-lg border bg-muted/40 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">Password strength</span>
        <span className="text-muted-foreground">{password ? LEVELS[score] : "—"}</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1 rounded-full", i <= score ? FILL[score] : "bg-border")} />
        ))}
      </div>
      <ul className="mt-3 grid gap-1.5 text-xs">
        {rules.map((r) => (
          <li key={r.label} className={cn("flex items-center gap-2", r.ok ? "text-good-text" : "text-muted-foreground")}>
            {r.ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5 opacity-60" aria-hidden />}
            <span>{r.label}</span>
            <span className="sr-only">{r.ok ? "(met)" : "(not met)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
