import { create } from "zustand";
import { createUsersSlice, type UsersSlice } from "./slice/users.slice";

export type TeamStore = UsersSlice;

export const useTeamStore = create<TeamStore>()((...a) => ({
  ...createUsersSlice(...a),
}));
