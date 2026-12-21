"use client";

import { AlertTriangle, Bell, ChevronRight, CircleAlert, Info, KeyRound, LogOut, Menu, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { MenuButton, Popover } from "@/components/ui/popover";
import { toast } from "@/datasource/_base/toast";
import { useCurrentUser, usePasswordReset, useSession } from "@/datasource/auth";
import { useDeskAttention, usePilotAttention, type AttentionItem } from "@/datasource/insights";
import { useTeamStore } from "@/datasource/team";
import { useTradingStore } from "@/datasource/trading";
import { cn } from "@/lib/cn";
import { locate } from "./nav";

export function Topbar({ onOpenMenu, onOpenSearch }: { onOpenMenu: () => void; onOpenSearch: () => void }) {
  const user = useCurrentUser();
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-6">
      <button type="button" onClick={onOpenMenu} className="-ml-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden" aria-label="Open menu">
        <Menu className="size-5" />
      </button>
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-8 items-center gap-2 rounded-md border bg-background/60 px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted sm:w-64"
          aria-label="Search"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="hidden sm:inline">Search…</span>
          <kbd className="ml-auto hidden rounded border bg-card px-1.5 font-mono text-[10px] sm:inline">⌘K</kbd>
        </button>
        {user.role === "admin" ? <DeskNotifications /> : <PilotNotifications />}
        <UserMenu />
      </div>
    </header>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const { section, item } = locate(pathname);
  const detailId = pathname.match(/^\/(?:metatrader|pilots)\/([^/]+)/)?.[1];
  const accountLabel = useTradingStore((s) => (detailId ? s.accounts[detailId]?.data?.label : undefined));
  const pilotName = useTeamStore((s) => (detailId ? s.users.data.find((u) => u.id === detailId)?.name : undefined));
  const detail = detailId ? (pathname.startsWith("/metatrader") ? (accountLabel ?? "Account") : (pilotName ?? "Pilot")) : null;

  const crumbs: { label: string; href?: string }[] = [];
  if (section) crumbs.push({ label: section });
  if (item) crumbs.push({ label: item.label, href: detail ? item.href : undefined });
  if (detail) crumbs.push({ label: detail });

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          // Phones show only the current page; the trail starts at sm.
          return (
            <li key={i} className={cn("min-w-0 items-center gap-1.5", last ? "flex" : "hidden sm:flex")}>
              {i > 0 && <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground/70 sm:block" aria-hidden />}
              {c.href && !last ? (
                <Link href={c.href} className="truncate text-muted-foreground hover:text-foreground">
                  {c.label}
                </Link>
              ) : (
                <span className={cn("truncate", last ? "font-medium text-foreground" : "text-muted-foreground")} aria-current={last ? "page" : undefined}>
                  {c.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function DeskNotifications() {
  return <Notifications {...useDeskAttention()} />;
}

function PilotNotifications() {
  return <Notifications {...usePilotAttention()} />;
}

const TONE_ICON = {
  critical: CircleAlert,
  warning: AlertTriangle,
  info: Info,
} as const;
const TONE_CLASS = {
  critical: "text-critical",
  warning: "text-warning-text",
  info: "text-chart-1",
} as const;

function Notifications({ items, loading }: { items: AttentionItem[]; loading: boolean }) {
  const urgent = items.filter((i) => i.tone !== "info").length;
  return (
    <Popover
      className="w-[22rem]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label={`Notifications${items.length ? `, ${items.length} items` : ""}`}
          className="relative grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Bell className="size-4" />
          {items.length > 0 && (
            <span
              className={cn(
                "absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold text-white",
                urgent ? "bg-critical" : "bg-chart-1",
              )}
            >
              {items.length}
            </span>
          )}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-semibold">Needs attention</p>
            {items.length > 0 && <Badge tone={urgent ? "critical" : "neutral"}>{items.length}</Badge>}
          </div>
          {loading && !items.length ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Checking…</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing needs attention right now.</p>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {items.map((it) => {
                const Icon = TONE_ICON[it.tone];
                return (
                  <li key={it.id}>
                    <Link href={it.href} onClick={close} className="flex gap-3 px-4 py-3 transition-colors hover:bg-muted/60">
                      <Icon className={cn("mt-0.5 size-4 shrink-0", TONE_CLASS[it.tone])} aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm text-foreground">{it.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{it.detail}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Popover>
  );
}

function UserMenu() {
  const user = useCurrentUser();
  const { logout } = useSession();
  const { requestPasswordReset } = usePasswordReset();
  const router = useRouter();
  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Popover
      className="w-64 p-1.5"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Account menu"
          className="ml-1 grid size-8 place-items-center rounded-full border bg-accent text-xs font-semibold text-accent-foreground transition-shadow hover:ring-3 hover:ring-ring/20"
        >
          {initials}
        </button>
      )}
    >
      {(close) => (
        <div role="menu">
          <div className="px-2.5 pt-2 pb-3">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <div className="mt-2 flex items-center gap-1.5">
              <Badge tone={user.role === "admin" ? "primary" : "neutral"}>{user.role === "admin" ? "Admin" : "Pilot"}</Badge>
              {user.accountCode && <span className="font-mono text-xs text-muted-foreground">{user.accountCode}</span>}
            </div>
          </div>
          <div className="border-t pt-1.5">
            <MenuButton
              icon={KeyRound}
              onClick={async () => {
                close();
                try {
                  await requestPasswordReset(user.email);
                  toast.success(`Password reset link sent to ${user.email}`);
                } catch {
                  toast.error("Couldn’t send the reset link. Try again in a minute.");
                }
              }}
            >
              Change password
            </MenuButton>
            <MenuButton
              icon={LogOut}
              onClick={async () => {
                close();
                await logout();
                router.replace("/login?notice=signed-out");
                router.refresh();
              }}
            >
              Sign out
            </MenuButton>
          </div>
        </div>
      )}
    </Popover>
  );
}
