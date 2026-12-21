import { z } from "zod";
import { passwordSchema } from "../session/dto.ts";

export const tokenParam = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/, "invalid invite link") });

export const acceptInviteBody = z.object({
  password: passwordSchema,
  name: z.string().trim().min(1).max(120).optional(),
});
export type AcceptInviteBody = z.infer<typeof acceptInviteBody>;
