import type { StateCreator } from "zustand";
import { api, errorMessage } from "../../_base/api/client";
import type { AcceptInviteInput, InviteInfoDto, UserDto } from "../auth.type";
import type { AuthStore } from "../auth.slice";

export interface InviteSlice {
  invite: { status: "idle" | "loading" | "ready" | "error"; info: InviteInfoDto | null; error: string | null };
  loadInvite(token: string): Promise<void>;
  /** Throws on failure: the form shows the message inline. */
  acceptInvite(token: string, input: AcceptInviteInput): Promise<UserDto>;
}

export const createInviteSlice: StateCreator<AuthStore, [], [], InviteSlice> = (set) => ({
  invite: { status: "idle", info: null, error: null },
  async loadInvite(token) {
    set({ invite: { status: "loading", info: null, error: null } });
    try {
      const info = await api.get<InviteInfoDto>(`/auth/invite/${encodeURIComponent(token)}`);
      set({ invite: { status: "ready", info, error: null } });
    } catch (err) {
      set({ invite: { status: "error", info: null, error: errorMessage(err) } });
    }
  },
  async acceptInvite(token, input) {
    const user = await api.post<UserDto>(`/auth/invite/${encodeURIComponent(token)}/accept`, input);
    set({ user });
    return user;
  },
});
