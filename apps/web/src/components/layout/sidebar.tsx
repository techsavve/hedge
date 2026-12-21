"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/datasource/auth";
import { cn } from "@/lib/cn";
import { isActive, navFor } from "./nav";

/** Workspace block, grouped navigation, collapse toggle. `collapsed` shows icons only (desktop). */
export function Sidebar({ collapsed, onToggle, onNavigate }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const user = useCurrentUser();
  const pathname = usePathname();
  const sections = navFor(user.role === "admin");

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border", collapsed ? "justify-center px-2" : "px-4")}>
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-[11px] font-semibold tracking-wide text-primary-foreground" aria-hidden>
          CH
        </span>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">CIS Holdings</p>
            <p className="truncate text-xs text-muted-foreground">Prop desk</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        {sections.map((s, si) => (
          <div key={s.title ?? si} className={cn(si > 0 && "mt-5")}>
            {s.title &&
              (collapsed ? (
                <div className="mx-2 mb-2 border-t border-sidebar-border" aria-hidden />
              ) : (
                <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{s.title}</p>
              ))}
            <ul className="flex flex-col gap-0.5">
              {s.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "relative flex h-8 items-center gap-2.5 rounded-md text-sm transition-colors",
                        collapsed ? "justify-center px-0" : "px-2.5",
                        active
                          ? "bg-card font-medium text-sidebar-foreground shadow-card"
                          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
                      )}
                    >
                      {active && !collapsed && <span className="absolute inset-y-1.5 -left-3 w-[3px] rounded-r-full bg-primary" aria-hidden />}
                      <Icon className={cn("size-4 shrink-0", active && "text-primary")} aria-hidden />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {onToggle && (
        <div className="hidden border-t border-sidebar-border p-3 lg:block">
          <button
            type="button"
            onClick={onToggle}
            className={cn(
              "flex h-8 w-full items-center gap-2.5 rounded-md text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
              collapsed ? "justify-center" : "px-2.5",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : undefined}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      )}
    </div>
  );
}
