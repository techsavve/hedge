"use client";

import { CornerDownLeft, Search, User, UserPlus, Wallet, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePilots } from "@/datasource/team";
import { useMtAccounts } from "@/datasource/trading";
import { useCurrentUser } from "@/datasource/auth";
import { cn } from "@/lib/cn";
import { navFor } from "./nav";

interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  href: string;
  keywords?: string;
}

/** ⌘K / Ctrl+K anywhere opens it. Jumps to pages, pilots and MetaTrader accounts. */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;
  return <Palette onClose={() => onOpenChange(false)} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  const user = useCurrentUser();
  const isAdmin = user.role === "admin";
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const accounts = useMtAccounts();

  const base = useMemo<Command[]>(() => {
    const pages = navFor(isAdmin).flatMap((s) =>
      s.items.map((i) => ({ id: `page:${i.href}`, group: "Pages", label: i.label, hint: s.title ?? undefined, icon: i.icon, href: i.href, keywords: i.keywords })),
    );
    const accts = accounts.data.map((a) => ({
      id: `acct:${a.id}`,
      group: "MetaTrader accounts",
      label: a.label,
      hint: isAdmin ? `${a.pilotName} · ${a.login}` : String(a.login),
      icon: Wallet,
      href: `/metatrader/${a.id}`,
      keywords: `${a.broker} ${a.server} ${a.pilotName}`,
    }));
    const actions = isAdmin ? [{ id: "act:invite", group: "Actions", label: "Invite a user", icon: UserPlus, href: "/users?invite=1", keywords: "add new pilot admin" }] : [];
    return [...actions, ...pages, ...accts];
  }, [isAdmin, accounts.data]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/30 px-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="w-full max-w-xl overflow-hidden rounded-xl border bg-popover shadow-[0_24px_48px_-16px_rgb(24_27_33/0.35)]">
        {isAdmin ? <WithPilots base={base} query={query} render={body} /> : body(filter(base, query))}
      </div>
    </div>
  );

  /** A render function, not a component: a nested component would remount the input on every keystroke. */
  function body(items: Command[]) {
    const clamped = Math.min(active, Math.max(items.length - 1, 0));
    const go = (c: Command | undefined) => {
      if (!c) return;
      onClose();
      router.push(c.href);
    };
    const groups = [...new Set(items.map((i) => i.group))];
    let index = -1;
    return (
      <>
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => (setQuery(e.target.value), setActive(0))}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") (e.preventDefault(), setActive((i) => Math.min(i + 1, items.length - 1)));
              else if (e.key === "ArrowUp") (e.preventDefault(), setActive((i) => Math.max(i - 1, 0)));
              else if (e.key === "Enter") (e.preventDefault(), go(items[clamped]));
              else if (e.key === "Escape") onClose();
            }}
            placeholder={isAdmin ? "Search pages, pilots and accounts…" : "Search pages and accounts…"}
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            aria-label="Search"
            aria-controls="palette-results"
          />
          <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <ul id="palette-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No matches for “{query}”.</li>}
          {groups.map((g) => (
            <li key={g} role="presentation">
              <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{g}</p>
              <ul role="presentation">
                {items
                  .filter((i) => i.group === g)
                  .map((c) => {
                    index += 1;
                    const i = index;
                    const Icon = c.icon;
                    return (
                      <li
                        key={c.id}
                        role="option"
                        aria-selected={i === clamped}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => go(c)}
                        className={cn("flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm", i === clamped ? "bg-accent text-accent-foreground" : "text-foreground")}
                      >
                        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="truncate">{c.label}</span>
                        {c.hint && <span className="ml-auto truncate text-xs text-muted-foreground">{c.hint}</span>}
                        {i === clamped && <CornerDownLeft className={cn("size-3.5 shrink-0 text-muted-foreground", !c.hint && "ml-auto")} aria-hidden />}
                      </li>
                    );
                  })}
              </ul>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t bg-muted/50 px-4 py-2 text-[11px] text-muted-foreground">
          <span>
            <kbd className="font-mono">↑↓</kbd> to move
          </span>
          <span>
            <kbd className="font-mono">↵</kbd> to open
          </span>
        </div>
      </>
    );
  }
}

/** Admin-only: adds pilots to the results (the user list is an admin endpoint). */
function WithPilots({ base, query, render }: { base: Command[]; query: string; render: (items: Command[]) => React.ReactNode }) {
  const pilots = usePilots();
  const all = useMemo(
    () => [
      ...base,
      ...pilots.data.map((p) => ({
        id: `pilot:${p.id}`,
        group: "Pilots",
        label: p.name,
        hint: p.accountCode ?? p.email,
        icon: User,
        href: `/pilots/${p.id}`,
        keywords: `${p.email} ${p.accountCode ?? ""}`,
      })),
    ],
    [base, pilots.data],
  );
  return <>{render(filter(all, query))}</>;
}

/** Substring match on label, hint and keywords. With no query, long groups are cut to a few entries. */
function filter(items: Command[], query: string): Command[] {
  const q = query.trim().toLowerCase();
  if (q) return items.filter((i) => `${i.label} ${i.hint ?? ""} ${i.keywords ?? ""}`.toLowerCase().includes(q));
  const seen = new Map<string, number>();
  return items.filter((i) => {
    const n = (seen.get(i.group) ?? 0) + 1;
    seen.set(i.group, n);
    return i.group === "Pages" || i.group === "Actions" || n <= 5;
  });
}
