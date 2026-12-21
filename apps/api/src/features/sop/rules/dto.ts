import type { SopRuleRecord } from "@hedge/db";
import type { SopRuleDto } from "@hedge/shared";
import { z } from "zod";

export const createRuleBody = z.object({
  label: z.string().trim().min(1).max(120),
  key: z
    .string()
    .trim()
    .regex(/^[a-z0-9_]{2,40}$/, "use 2-40 lowercase letters, digits or _")
    .optional(),
  description: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});
export type CreateRuleBody = z.infer<typeof createRuleBody>;

export const updateRuleBody = z
  .object({
    label: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).nullable(),
    sortOrder: z.number().int().min(0).max(10_000),
    active: z.boolean(),
  })
  .partial();
export type UpdateRuleBody = z.infer<typeof updateRuleBody>;

export const toRuleDto = (r: SopRuleRecord): SopRuleDto => ({ ...r });

/** "1-Pip Buffer" → "1_pip_buffer" */
export const ruleKeyFromLabel = (label: string): string =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40)
    .padEnd(2, "_");
