"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTeamStore } from "./team.slice";

/** All users (admins only), loaded on first use. */
export function useUsers() {
  const state = useTeamStore(
    useShallow((s) => ({
      users: s.users,
      loadUsers: s.loadUsers,
      inviteUser: s.inviteUser,
      resendInvite: s.resendInvite,
      sendPasswordReset: s.sendPasswordReset,
      updateUser: s.updateUser,
      deleteUser: s.deleteUser,
    })),
  );
  useEffect(() => {
    if (useTeamStore.getState().users.status === "idle") void useTeamStore.getState().loadUsers();
  }, []);
  return state;
}

/** Pilots only, for pickers. */
export function usePilots() {
  const { users } = useUsers();
  return { ...users, data: users.data.filter((u) => u.role === "pilot" && u.status !== "disabled") };
}
