import { ClipboardCheck, LayoutDashboard, ListChecks, Users, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Other path prefixes that count as this item being active. */
  also?: string[];
  adminOnly?: boolean;
  /** Extra words the command palette matches on. */
  keywords?: string;
}

export interface NavSection {
  title: string | null;
  items: NavItem[];
}

/** The app's information architecture: the sidebar, breadcrumbs and command palette all read from here. */
export const NAV: NavSection[] = [
  { title: null, items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard, keywords: "home dashboard" }] },
  {
    title: "Compliance",
    items: [
      { href: "/evaluations", label: "Evaluations", icon: ClipboardCheck, keywords: "sop log sessions audit" },
      { href: "/settings/rules", label: "SOP checklist", icon: ListChecks, adminOnly: true, keywords: "rules checks" },
    ],
  },
  { title: "Trading", items: [{ href: "/metatrader", label: "MetaTrader accounts", icon: Wallet, keywords: "mt4 mt5 balance equity drawdown" }] },
  {
    title: "Administration",
    items: [{ href: "/users", label: "Users & access", icon: Users, also: ["/pilots"], adminOnly: true, keywords: "invite pilots admins team" }],
  },
];

export const navFor = (isAdmin: boolean): NavSection[] =>
  NAV.map((s) => ({ ...s, items: s.items.filter((i) => isAdmin || !i.adminOnly) })).filter((s) => s.items.length);

export const isActive = (pathname: string, item: NavItem) =>
  [item.href, ...(item.also ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));

/** Section + page for a path, for breadcrumbs. Detail pages add their own last crumb. */
export function locate(pathname: string): { section: string | null; item: NavItem | null } {
  for (const s of NAV) for (const i of s.items) if (isActive(pathname, i)) return { section: s.title, item: i };
  return { section: null, item: null };
}
