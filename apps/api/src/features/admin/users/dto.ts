import type { UserRecord } from "@hedge/db";
import { ROLES, USER_STATUSES, type UserDto } from "@hedge/shared";
import { z } from "zod";

export const inviteUserBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().min(1).max(120),
  role: z.enum(ROLES),
  /** Pilots get the next free code (e.g. CIS-P05) when this is left empty. */
  accountCode: z.string().trim().max(32).optional().nullable(),
});
export type InviteUserBody = z.infer<typeof inviteUserBody>;

export const updateUserBody = z
  .object({
    name: z.string().trim().min(1).max(120),
    role: z.enum(ROLES),
    status: z.enum(USER_STATUSES).exclude(["invited"]),
    accountCode: z.string().trim().max(32).nullable(),
  })
  .partial()
  .refine((b) => Object.keys(b).length > 0, "nothing to update");
export type UpdateUserBody = z.infer<typeof updateUserBody>;

export const listUsersQuery = z.object({ role: z.enum(ROLES).optional() });

export function toUserDto(u: UserRecord): UserDto {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    accountCode: u.accountCode,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  };
}
