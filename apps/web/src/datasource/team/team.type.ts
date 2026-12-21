export type { InviteResultDto, PasswordResetResultDto, Role, UserDto, UserStatus } from "@hedge/shared";

export interface InviteUserInput {
  email: string;
  name: string;
  role: "admin" | "pilot";
  accountCode?: string | null;
}

export interface UpdateUserInput {
  name?: string;
  role?: "admin" | "pilot";
  status?: "active" | "disabled";
  accountCode?: string | null;
}
