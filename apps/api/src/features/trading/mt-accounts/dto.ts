import type { MtAccountRecord, MtSnapshotRecord } from "@hedge/db";
import { ACCOUNT_PHASES, ACCOUNT_STATUSES, PLATFORMS, type MtAccountDto } from "@hedge/shared";
import { z } from "zod";

const money = z.number().finite().min(0).max(1e12);
const pct = z.number().finite().min(0).max(100);

export const createAccountBody = z.object({
  userId: z.string().uuid(),
  label: z.string().trim().min(1).max(80),
  platform: z.enum(PLATFORMS),
  broker: z.string().trim().min(1).max(80),
  server: z.string().trim().min(1).max(120),
  login: z.string().trim().min(1).max(40),
  /** Trading (or investor) password. Stored encrypted; only the owner and admins can reveal it. */
  password: z.string().min(1).max(200).nullable().optional(),
  phase: z.enum(ACCOUNT_PHASES).default("evaluation"),
  status: z.enum(ACCOUNT_STATUSES).default("active"),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "use a 3-letter currency code")
    .default("USD"),
  startingBalance: money.refine((n) => n > 0, "must be more than 0"),
  balance: money.optional(),
  equity: money.optional(),
  profitTargetPct: pct.default(8),
  maxDrawdownPct: pct.default(10),
  dailyDrawdownPct: pct.default(5),
  terminalUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => /^https:\/\//.test(u), "must be an https:// link")
    .nullable()
    .optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type CreateAccountBody = z.infer<typeof createAccountBody>;

/** Every field optional; `password: null` clears it, leaving it out keeps it. */
export const updateAccountBody = createAccountBody
  .extend({ balance: money, equity: money })
  .partial()
  .refine((b) => Object.keys(b).length > 0, "nothing to update");
export type UpdateAccountBody = z.infer<typeof updateAccountBody>;

export const listAccountsQuery = z.object({ userId: z.string().uuid().optional() });

export function toAccountDto(a: MtAccountRecord, snapshots?: MtSnapshotRecord[]): MtAccountDto {
  const { passwordEnc, createdAt, updatedAt, ...rest } = a;
  return {
    ...rest,
    hasPassword: passwordEnc !== null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    ...(snapshots ? { snapshots: snapshots.map((s) => ({ ...s, recordedAt: s.recordedAt.toISOString() })) } : {}),
  };
}
