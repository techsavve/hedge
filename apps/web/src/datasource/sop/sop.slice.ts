import { create } from "zustand";
import { createEvaluationsSlice, type EvaluationsSlice } from "./slice/evaluations.slice";
import { createRulesSlice, type RulesSlice } from "./slice/rules.slice";

export type SopStore = RulesSlice & EvaluationsSlice;

export const useSopStore = create<SopStore>()((...a) => ({
  ...createRulesSlice(...a),
  ...createEvaluationsSlice(...a),
}));
