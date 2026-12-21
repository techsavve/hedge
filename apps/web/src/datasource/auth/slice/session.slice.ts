import type { StateCreator } from "zustand";
import { api } from "../../_base/api/client";
import type { LoginInput, UserDto } from "../auth.type";
import type { AuthStore } from "../auth.slice";

export interface SessionSlice {
  user: UserDto | null;
  /** Set from the server-rendered layout so the first paint already knows the user. */
  hydrate(user: UserDto | null): void;
  /** Throws on failure: the login form shows the message inline. */
  login(input: LoginInput): Promise<UserDto>;
  logout(): Promise<void>;
}

export const createSessionSlice: StateCreator<AuthStore, [], [], SessionSlice> = (set) => ({
  user: null,
  hydrate: (user) => set({ user }),
  async login(input) {
    const user = await api.post<UserDto>("/auth/session", input);
    set({ user });
    return user;
  },
  async logout() {
    await api.delete("/auth/session").catch(() => undefined);
    set({ user: null });
  },
});
