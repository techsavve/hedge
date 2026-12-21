/**
 * The October 2026 Multi-Pilot SOP Evaluation Log (CIS Holdings), as demo data.
 * Each line: date, account code, outcome, then 13 check results in rule order
 * (P = pass, F = fail). Used only by `npm run seed:demo` and tests.
 */
import type { Outcome } from "@hedge/shared";

export const DEMO_RULES = [
  { key: "checkin_0630", label: "06:30 AM Check-in" },
  { key: "checkin_0700", label: "07:00 AM Check-in" },
  { key: "checkin_1000", label: "10:00 AM Check-in" },
  { key: "checkin_2000", label: "20:00 PM Check-in" },
  { key: "pc_rdp_only", label: "PC/RDP Only (No Phone Exec)" },
  { key: "m3_timeframe", label: "M3 Timeframe" },
  { key: "asian_high_low", label: "Asian High/Low Marked" },
  { key: "execution_window", label: "Execution Window (7-10AM)" },
  { key: "breakout_confirmed", label: "Breakout Confirmed" },
  { key: "pullback_entry", label: "Pullback Entry" },
  { key: "pip_buffer", label: "1-Pip Buffer" },
  { key: "risk_cap", label: "Risk 0.25% Cap" },
  { key: "one_trade_limit", label: "1 Trade/Day Limit" },
] as const;

export const DEMO_PILOTS = [
  { accountCode: "CIS-P01", name: "Laleo", email: "laleo@pilots.example.com" },
  { accountCode: "CIS-P02", name: "Ayomide Joshua", email: "ayomide@pilots.example.com" },
  { accountCode: "CIS-P03", name: "Lucky Naji", email: "lucky@pilots.example.com" },
  { accountCode: "CIS-P04", name: "Official Venz Mr. Bright", email: "bright@pilots.example.com" },
] as const;

const ALL = "PPPPPPPPPPPPP";
const NEWS = "FFFFFFFFFFFFF";
const NO_EXEC = "PPPPPPPPFFFFF";

const LOG = `
2026-10-01 no_trade ${ALL} ${ALL} PPFFPPPPPPPPP ${ALL}
2026-10-02 news ${NEWS} ${NEWS} ${NEWS} ${NEWS}
2026-10-05 no_trade ${NO_EXEC} ${NO_EXEC} ${NO_EXEC} ${NO_EXEC}
2026-10-06 loss ${ALL} ${ALL} PPPPPPPPPPFPP ${ALL}
2026-10-07 win ${ALL} PPPPPPPPPPFPP PPPPPPPPPFFPP ${ALL}
2026-10-08 loss ${ALL} ${ALL} PPPPPPPPPPFPP ${ALL}
2026-10-09 no_trade ${NO_EXEC} ${NO_EXEC} ${NO_EXEC} ${NO_EXEC}
2026-10-12 loss ${ALL} ${ALL} ${ALL} PPFPPPPPPPFPP
2026-10-13 win ${ALL} PPPFPPPPPFPFP FFPPPPPFFPFFP ${ALL}
2026-10-14 news ${NEWS} ${NEWS} ${NEWS} ${NEWS}
2026-10-15 loss PPPPPPPPPFPPP PPPPPPPPPFPPP PPPPPPPPPFPPP PPPPPPPPPFPPP
2026-10-16 no_trade ${ALL} ${ALL} PPPPPPPPPFPPP PPPPPPPPPPFPP
2026-10-19 win PPPFPPPPPPPPP PPPFPPPPPPPPP PPPFPPPPPFFPP PPPFPPPPPPPPP
2026-10-20 no_trade PPFPPPPPPPPPP ${ALL} PPPPPPPPPFFPP ${ALL}
2026-10-21 news ${NEWS} ${NEWS} ${NEWS} ${NEWS}
2026-10-22 loss PPPPPPPPPFFPP PPPPPPPPPFFPP ${ALL} ${ALL}
2026-10-23 win ${ALL} ${ALL} PPFPPPPPPPPPP ${ALL}
2026-10-26 win ${ALL} ${ALL} ${ALL} ${ALL}
2026-10-27 win ${ALL} ${ALL} PPPPPPPPPPPPF ${ALL}
2026-10-28 news ${NEWS} ${NEWS} ${NEWS} ${NEWS}
2026-10-29 no_trade ${NO_EXEC} ${NO_EXEC} ${NO_EXEC} ${NO_EXEC}
2026-10-30 win ${ALL} ${ALL} PPPPPPPPPFFPP:loss PPPPPPPPPFFPP:loss
`;

export interface DemoEvaluation {
  sessionDate: string;
  accountCode: string;
  outcome: Outcome;
  checks: { key: string; label: string; passed: boolean }[];
}

export function demoEvaluations(): DemoEvaluation[] {
  const out: DemoEvaluation[] = [];
  for (const line of LOG.trim().split("\n")) {
    const [date, dayOutcome, ...patterns] = line.trim().split(/\s+/) as [string, Outcome, ...string[]];
    patterns.forEach((raw, i) => {
      const [pattern, override] = raw.split(":") as [string, Outcome | undefined];
      out.push({
        sessionDate: date,
        accountCode: DEMO_PILOTS[i]!.accountCode,
        outcome: override ?? dayOutcome,
        checks: DEMO_RULES.map((r, j) => ({ key: r.key, label: r.label, passed: pattern[j] === "P" })),
      });
    });
  }
  return out;
}
