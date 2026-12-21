import type { StateCreator } from "zustand";
import { api } from "../../_base/api/client";
import type { PasswordResetInfoDto, UserDto } from "../auth.type";
import type { AuthStore } from "../auth.slice";

/** Self-service password reset. Every call throws so the form can show the message inline. */
export interface PasswordSlice {
  /** Always succeeds for a well-formed email: the API never says whether the account exists. */
  requestPasswordReset(email: string): Promise<void>;
  lookupPasswordReset(token: string): Promise<PasswordResetInfoDto>;
  /** Sets the new password, signs out every other session and signs this browser in. */
  resetPassword(token: string, password: string): Promise<UserDto>;
}

export const createPasswordSlice: StateCreator<AuthStore, [], [], PasswordSlice> = (set) => ({
  async requestPasswordReset(email) {
    await api.post("/auth/password/forgot", { email });
  },
  lookupPasswordReset: (token) => api.get<PasswordResetInfoDto>(`/auth/password/reset/${encodeURIComponent(token)}`),
  async resetPassword(token, password) {
    const user = await api.post<UserDto>(`/auth/password/reset/${encodeURIComponent(token)}`, { password });
    set({ user });
    return user;
  },
});
