import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const control = cn(
  "w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-card transition-colors",
  "placeholder:text-muted-foreground/70 focus:border-ring focus:ring-3 focus:ring-ring/20 focus:outline-none",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
);

export function Field({ label, hint, error, children, className }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[13px] font-medium text-foreground">{label}</span>
      {children}
      {error ? <span className="text-xs text-critical-text">{error}</span> : hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cn(control, "h-9", className)} />;
}

/** Chevron for native selects, drawn in --muted-foreground. */
const chevron =
  "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235a6072' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:16px] bg-[position:right_0.55rem_center] bg-no-repeat";

/** Native select (keyboard + mobile pickers for free), our own chevron. */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cn(control, chevron, "h-9 cursor-pointer appearance-none pr-8", className)}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cn(control, "min-h-20 py-2", className)} />;
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-critical/25 bg-critical-soft px-3 py-2 text-sm text-critical-text">
      {message}
    </p>
  );
}
