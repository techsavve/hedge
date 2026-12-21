"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTradingStore } from "./trading.slice";

const actions = (s: ReturnType<typeof useTradingStore.getState>) => ({
  saveAccount: s.saveAccount,
  deleteAccount: s.deleteAccount,
  revealCredentials: s.revealCredentials,
});

/** Accounts for one pilot, or every account the viewer may see. */
export function useMtAccounts(userId = "") {
  const entry = useTradingStore((s) => s.accountLists[userId]);
  const acts = useTradingStore(useShallow(actions));
  useEffect(() => {
    void useTradingStore.getState().loadAccounts(userId);
  }, [userId]);
  return {
    status: entry?.status ?? "loading",
    data: entry?.data ?? [],
    error: entry?.error ?? null,
    reload: () => useTradingStore.getState().loadAccounts(userId),
    ...acts,
  };
}

/** One account with its balance/equity history. */
export function useMtAccount(id: string) {
  const entry = useTradingStore((s) => s.accounts[id]);
  const acts = useTradingStore(useShallow(actions));
  useEffect(() => {
    void useTradingStore.getState().loadAccount(id);
  }, [id]);
  return {
    status: entry?.status ?? "loading",
    data: entry?.data ?? null,
    error: entry?.error ?? null,
    reload: () => useTradingStore.getState().loadAccount(id),
    ...acts,
  };
}
