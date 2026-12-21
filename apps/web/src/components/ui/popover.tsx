"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Click-to-open panel anchored under its trigger. Closes on outside click and Esc.
 * `trigger` receives the open state and a toggle so it can render its own button.
 */
export function Popover({
  trigger,
  children,
  align = "end",
  className,
}: {
  trigger: (state: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={cn(
            "absolute top-full z-40 mt-2 rounded-xl border bg-popover text-popover-foreground shadow-[0_12px_32px_-12px_rgb(24_27_33/0.28)]",
            align === "end" ? "right-0" : "left-0",
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** One row in a popover menu. */
export function MenuButton({ icon: Icon, children, onClick, danger }: { icon?: React.ComponentType<{ className?: string }>; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
        danger ? "text-critical-text hover:bg-critical-soft" : "text-foreground hover:bg-muted",
      )}
    >
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
      {children}
    </button>
  );
}
