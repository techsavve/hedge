import { z } from "zod";
import { passwordSchema } from "../session/dto.ts";

export const tokenParam = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/, "invalid reset link") });

export const forgotPasswordBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBody>;

export const resetPasswordBody = z.object({ password: passwordSchema });
export type ResetPasswordBody = z.infer<typeof resetPasswordBody>;
