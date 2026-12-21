"use client";

import { clsx } from "clsx";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useToasts } from "@/datasource/_base/toast";

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4">
      {toasts.map((t) => {
        const Icon = t.kind === "success" ? CheckCircle2 : t.kind === "error" ? XCircle : Info;
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border bg-popover px-3.5 py-3 text-sm text-popover-foreground shadow-[0_8px_24px_-8px_rgb(24_27_33/0.2)]"
          >
            <Icon className={clsx("mt-0.5 size-4 shrink-0", t.kind === "success" ? "text-good" : t.kind === "error" ? "text-critical" : "text-chart-1")} aria-hidden />
            <p className="flex-1">{t.message}</p>
            <button type="button" onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
