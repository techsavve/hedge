"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import type { UserDto } from "./auth.type";
import { useAuthStore } from "./auth.slice";

/**
 * The server-verified user for this request. Context (not the global store) so
 * server rendering sees it and one request's user can never leak into another's.
 */
const CurrentUserContext = createContext<UserDto | null>(null);

export function useSession() {
  return useAuthStore(useShallow((s) => ({ user: s.user, login: s.login, logout: s.logout })));
}

/** The signed-in user; only used under the (protected) layout, where one always exists. */
export function useCurrentUser(): UserDto {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error("useCurrentUser outside a signed-in layout");
  return user;
}

export function useIsAdmin(): boolean {
  return useContext(CurrentUserContext)?.role === "admin";
}

export function useInvite() {
  return useAuthStore(useShallow((s) => ({ invite: s.invite, loadInvite: s.loadInvite, acceptInvite: s.acceptInvite })));
}

export function usePasswordReset() {
  return useAuthStore(
    useShallow((s) => ({ requestPasswordReset: s.requestPasswordReset, lookupPasswordReset: s.lookupPasswordReset, resetPassword: s.resetPassword })),
  );
}

/** Provides the user to the tree and mirrors it into the client store. */
export function SessionHydrator({ user, children }: { user: UserDto; children: ReactNode }) {
  useEffect(() => {
    useAuthStore.getState().hydrate(user);
  }, [user]);
  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}
