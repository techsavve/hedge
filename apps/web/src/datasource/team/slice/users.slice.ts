import type { StateCreator } from "zustand";
import { api, errorMessage, handleRequest } from "../../_base/api/client";
import { idle, type Loadable } from "../../_base/load-state";
import type { InviteResultDto, InviteUserInput, PasswordResetResultDto, UpdateUserInput, UserDto } from "../team.type";
import type { TeamStore } from "../team.slice";

export interface UsersSlice {
  users: Loadable<UserDto[]>;
  loadUsers(): Promise<void>;
  /** Throws so the invite form can show the problem inline. */
  inviteUser(input: InviteUserInput): Promise<InviteResultDto>;
  resendInvite(id: string): Promise<InviteResultDto | undefined>;
  /** Emails an active user a reset link; the link comes back too, for when email isn't configured. */
  sendPasswordReset(id: string): Promise<PasswordResetResultDto | undefined>;
  updateUser(id: string, input: UpdateUserInput): Promise<UserDto | undefined>;
  deleteUser(id: string): Promise<boolean>;
}

const upsert = (list: UserDto[], u: UserDto) => (list.some((x) => x.id === u.id) ? list.map((x) => (x.id === u.id ? u : x)) : [...list, u]);

export const createUsersSlice: StateCreator<TeamStore, [], [], UsersSlice> = (set, get) => ({
  users: idle([]),

  async loadUsers() {
    set({ users: { ...get().users, status: get().users.data.length ? "ready" : "loading", error: null } });
    try {
      set({ users: { status: "ready", data: await api.get<UserDto[]>("/admin/users"), error: null } });
    } catch (err) {
      set({ users: { ...get().users, status: "error", error: errorMessage(err) } });
    }
  },

  async inviteUser(input) {
    const result = await api.post<InviteResultDto>("/admin/users", input);
    set({ users: { ...get().users, data: upsert(get().users.data, result.user) } });
    return result;
  },

  async resendInvite(id) {
    return handleRequest(() => api.post<InviteResultDto>(`/admin/users/${id}/invite`));
  },

  async sendPasswordReset(id) {
    return handleRequest(() => api.post<PasswordResetResultDto>(`/admin/users/${id}/password-reset`));
  },

  async updateUser(id, input) {
    const user = await handleRequest(() => api.patch<UserDto>(`/admin/users/${id}`, input), "Saved");
    if (user) set({ users: { ...get().users, data: upsert(get().users.data, user) } });
    return user;
  },

  async deleteUser(id) {
    const ok = await handleRequest(() => api.delete(`/admin/users/${id}`), "User deleted");
    if (ok) set({ users: { ...get().users, data: get().users.data.filter((u) => u.id !== id) } });
    return Boolean(ok);
  },
});
