import { ClipboardCheck, LineChart, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/layout/brand";

const CAPABILITIES = [
  { icon: ClipboardCheck, title: "Daily SOP scoring", body: "Every session checked against the desk’s rulebook, scored the same way every day." },
  { icon: LineChart, title: "Prop-rule tracking", body: "Balance, equity, profit target and drawdown headroom for every MetaTrader account." },
  { icon: ShieldCheck, title: "Invite-only access", body: "Admins decide who gets in. Pilots only ever see their own sessions and accounts." },
];

/**
 * Split layout for every signed-out page: the form on the left, the product on the right (large screens only).
 * Pages render just their form; this frame stays put as people move between sign-in, sign-up and reset.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const year = new Date().getUTCFullYear();
  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
        <BrandMark />
        <main className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-[400px]">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>© {year} CIS Holdings</span>
          <span>Need access? Contact your desk administrator.</span>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden bg-panel text-panel-foreground lg:flex lg:flex-col lg:justify-between lg:p-14" aria-label="About Hedge">
        <PanelPattern />
        <div className="relative">
          <p className="text-[13px] font-medium tracking-wide text-panel-accent uppercase">Prop desk operations</p>
          <h2 className="mt-4 max-w-md text-[32px] leading-[1.15] font-semibold tracking-tight">Discipline you can measure, session by session.</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-panel-muted">
            One place for the desk’s SOP compliance log, pilot performance and the funded accounts they trade.
          </p>
        </div>
        <ul className="relative grid max-w-md gap-6">
          {CAPABILITIES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/5">
                <Icon className="size-4 text-panel-accent" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-panel-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/** Quiet background motif: a fine grid with a rising bar series fading out at the bottom right. */
function PanelPattern() {
  const bars = [38, 52, 46, 61, 58, 70, 66, 78, 74, 86, 82, 92];
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden preserveAspectRatio="xMaxYMax slice" viewBox="0 0 600 800">
      <defs>
        <pattern id="auth-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="white" strokeOpacity="0.05" />
        </pattern>
        <linearGradient id="auth-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.12" />
          <stop offset="1" stopColor="white" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#auth-grid)" />
      {bars.map((h, i) => (
        <rect key={i} x={250 + i * 28} y={800 - h * 3.2} width="18" height={h * 3.2} rx="4" fill="url(#auth-fade)" />
      ))}
    </svg>
  );
}

/** Title block shared by the auth forms. */
export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-foreground">{title}</h1>
      {children && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}
