import { accountMetrics } from "@hedge/shared";
import { Activity, Check, Pause, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MeterTone } from "@/components/ui/stat";
import type { AccountStatus, MtAccountDto } from "@/datasource/trading";

export const PHASE_LABEL = { evaluation: "Evaluation", verification: "Verification", funded: "Funded" } as const;

const STATUS = {
  active: { tone: "primary", icon: Activity, label: "Active" },
  passed: { tone: "good", icon: Check, label: "Passed" },
  failed: { tone: "critical", icon: X, label: "Failed" },
  paused: { tone: "neutral", icon: Pause, label: "Paused" },
} as const;

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const s = STATUS[status];
  return (
    <Badge tone={s.tone} icon={s.icon}>
      {s.label}
    </Badge>
  );
}

export const metricsOf = (a: MtAccountDto) => accountMetrics(a);

/** How much of the drawdown allowance is gone: under half is fine, past 80% is critical. */
export const drawdownTone = (used: number): MeterTone => (used >= 80 ? "critical" : used >= 50 ? "warning" : "good");
