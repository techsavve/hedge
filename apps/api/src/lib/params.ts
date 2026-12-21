import { z } from "zod";

export const idParam = z.object({ id: z.string().uuid("invalid id") });
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "not a real date");
