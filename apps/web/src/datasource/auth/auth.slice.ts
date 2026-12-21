import { create } from "zustand";
import { createInviteSlice, type InviteSlice } from "./slice/invite.slice";
import { createPasswordSlice, type PasswordSlice } from "./slice/password.slice";
import { createSessionSlice, type SessionSlice } from "./slice/session.slice";

export type AuthStore = SessionSlice & InviteSlice & PasswordSlice;

export const useAuthStore = create<AuthStore>()((...a) => ({
  ...createSessionSlice(...a),
  ...createInviteSlice(...a),
  ...createPasswordSlice(...a),
}));
