import { create } from "zustand";
import { createMtAccountsSlice, type MtAccountsSlice } from "./slice/mt-accounts.slice";

export type TradingStore = MtAccountsSlice;

export const useTradingStore = create<TradingStore>()((...a) => ({
  ...createMtAccountsSlice(...a),
}));
