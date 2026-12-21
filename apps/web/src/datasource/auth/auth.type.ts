export type { InviteInfoDto, PasswordResetInfoDto, Role, UserDto } from "@hedge/shared";

export interface LoginInput {
  email: string;
  password: string;
}

export interface AcceptInviteInput {
  password: string;
  name?: string;
}
