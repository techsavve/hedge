import type { StateCreator } from "zustand";
import { api, errorMessage, handleRequest } from "../../_base/api/client";
import { idle, type Loadable } from "../../_base/load-state";
import type { RuleInput, SopRuleDto } from "../sop.type";
import type { SopStore } from "../sop.slice";

export interface RulesSlice {
  rules: Loadable<SopRuleDto[]>;
  loadRules(): Promise<void>;
  createRule(input: RuleInput): Promise<SopRuleDto | undefined>;
  updateRule(id: string, input: Partial<RuleInput>): Promise<SopRuleDto | undefined>;
  deleteRule(id: string): Promise<boolean>;
  /** Swap a rule with its neighbour in the checklist order. */
  moveRule(id: string, direction: -1 | 1): Promise<void>;
}

const sorted = (rules: SopRuleDto[]) => [...rules].sort((a, b) => a.sortOrder - b.sortOrder);

export const createRulesSlice: StateCreator<SopStore, [], [], RulesSlice> = (set, get) => ({
  rules: idle([]),

  async loadRules() {
    set({ rules: { ...get().rules, status: get().rules.data.length ? "ready" : "loading", error: null } });
    try {
      set({ rules: { status: "ready", data: await api.get<SopRuleDto[]>("/sop/rules"), error: null } });
    } catch (err) {
      set({ rules: { ...get().rules, status: "error", error: errorMessage(err) } });
    }
  },

  async createRule(input) {
    const rule = await handleRequest(() => api.post<SopRuleDto>("/sop/rules", input), "Rule added");
    if (rule) set({ rules: { ...get().rules, data: sorted([...get().rules.data, rule]) } });
    return rule;
  },

  async updateRule(id, input) {
    const rule = await handleRequest(() => api.patch<SopRuleDto>(`/sop/rules/${id}`, input));
    if (rule) set({ rules: { ...get().rules, data: sorted(get().rules.data.map((r) => (r.id === id ? rule : r))) } });
    return rule;
  },

  async deleteRule(id) {
    const ok = await handleRequest(() => api.delete(`/sop/rules/${id}`), "Rule deleted");
    if (ok) set({ rules: { ...get().rules, data: get().rules.data.filter((r) => r.id !== id) } });
    return Boolean(ok);
  },

  async moveRule(id, direction) {
    const list = sorted(get().rules.data);
    const i = list.findIndex((r) => r.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = list[i]!;
    const b = list[j]!;
    // Re-number so equal sort orders can still be swapped.
    const orderA = j + 1;
    const orderB = i + 1;
    await Promise.all([get().updateRule(a.id, { sortOrder: orderA }), get().updateRule(b.id, { sortOrder: orderB })]);
  },
});
