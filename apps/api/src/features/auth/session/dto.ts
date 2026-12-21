import { z } from "zod";

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});
export type LoginBody = z.infer<typeof loginBody>;

export const passwordSchema = z
  .string()
  .min(8, "use at least 8 characters")
  .max(200, "use at most 200 characters");
