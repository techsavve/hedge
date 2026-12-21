export type { AccountPhase, AccountStatus, MtAccountDto, MtCredentialsDto, MtSnapshotDto, Platform } from "@hedge/shared";
import type { AccountPhase, AccountStatus, Platform } from "@hedge/shared";

export interface MtAccountInput {
  userId: string;
  label: string;
  platform: Platform;
  broker: string;
  server: string;
  login: string;
  /** undefined keeps the stored password, null clears it. */
  password?: string | null;
  phase: AccountPhase;
  status: AccountStatus;
  currency: string;
  startingBalance: number;
  balance?: number;
  equity?: number;
  profitTargetPct: number;
  maxDrawdownPct: number;
  dailyDrawdownPct: number;
  terminalUrl?: string | null;
  notes?: string | null;
}
