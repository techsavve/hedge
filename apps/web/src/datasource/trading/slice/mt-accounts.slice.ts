import type { StateCreator } from "zustand";
import { api, errorMessage, handleRequest } from "../../_base/api/client";
import type { Loadable } from "../../_base/load-state";
import type { MtAccountDto, MtAccountInput, MtCredentialsDto } from "../trading.type";
import type { TradingStore } from "../trading.slice";

export interface MtAccountsSlice {
  /** Lists keyed by pilot id ("" = every account the viewer may see). */
  accountLists: Record<string, Loadable<MtAccountDto[]>>;
  /** Full accounts (with balance history) keyed by id. */
  accounts: Record<string, Loadable<MtAccountDto | null>>;
  loadAccounts(userId?: string): Promise<void>;
  loadAccount(id: string): Promise<void>;
  saveAccount(input: Partial<MtAccountInput>, id?: string): Promise<MtAccountDto | undefined>;
  deleteAccount(id: string): Promise<boolean>;
  revealCredentials(id: string): Promise<MtCredentialsDto | undefined>;
}

export const createMtAccountsSlice: StateCreator<TradingStore, [], [], MtAccountsSlice> = (set, get) => ({
  accountLists: {},
  accounts: {},

  async loadAccounts(userId = "") {
    const prev = get().accountLists[userId];
    set({ accountLists: { ...get().accountLists, [userId]: { data: prev?.data ?? [], status: prev ? "ready" : "loading", error: null } } });
    try {
      const data = await api.get<MtAccountDto[]>("/trading/mt-accounts", { userId: userId || undefined });
      set({ accountLists: { ...get().accountLists, [userId]: { data, status: "ready", error: null } } });
    } catch (err) {
      set({ accountLists: { ...get().accountLists, [userId]: { data: prev?.data ?? [], status: "error", error: errorMessage(err) } } });
    }
  },

  async loadAccount(id) {
    const prev = get().accounts[id];
    set({ accounts: { ...get().accounts, [id]: { data: prev?.data ?? null, status: prev?.data ? "ready" : "loading", error: null } } });
    try {
      const data = await api.get<MtAccountDto>(`/trading/mt-accounts/${id}`);
      set({ accounts: { ...get().accounts, [id]: { data, status: "ready", error: null } } });
    } catch (err) {
      set({ accounts: { ...get().accounts, [id]: { data: prev?.data ?? null, status: "error", error: errorMessage(err) } } });
    }
  },

  async saveAccount(input, id) {
    const saved = await handleRequest(
      () => (id ? api.patch<MtAccountDto>(`/trading/mt-accounts/${id}`, input) : api.post<MtAccountDto>("/trading/mt-accounts", input)),
      id ? "Account updated" : "Account created",
    );
    if (saved) {
      set({ accounts: { ...get().accounts, [saved.id]: { data: saved, status: "ready", error: null } } });
      await Promise.all(Object.keys(get().accountLists).map((k) => get().loadAccounts(k)));
    }
    return saved;
  },

  async deleteAccount(id) {
    const ok = await handleRequest(() => api.delete(`/trading/mt-accounts/${id}`), "Account deleted");
    if (ok) {
      const lists = Object.fromEntries(
        Object.entries(get().accountLists).map(([k, l]) => [k, { ...l, data: l.data.filter((a) => a.id !== id) }]),
      );
      const { [id]: _gone, ...accounts } = get().accounts;
      set({ accountLists: lists, accounts });
    }
    return Boolean(ok);
  },

  async revealCredentials(id) {
    return handleRequest(() => api.post<MtCredentialsDto>(`/trading/mt-accounts/${id}/credentials`));
  },
});
