import type { StateCreator } from "zustand";
import { api, errorMessage, handleRequest } from "../../_base/api/client";
import type { Loadable } from "../../_base/load-state";
import { filterKey, type EvaluationDto, type EvaluationFilter, type EvaluationInput, type EvaluationReportDto } from "../sop.type";
import type { SopStore } from "../sop.slice";

export interface EvaluationsSlice {
  /** Cached by filter, so the overview and a pilot's page don't overwrite each other. */
  lists: Record<string, Loadable<EvaluationDto[]> & { filter: EvaluationFilter }>;
  reports: Record<string, Loadable<EvaluationReportDto | null> & { filter: EvaluationFilter }>;
  loadEvaluations(filter: EvaluationFilter): Promise<void>;
  loadReport(filter: EvaluationFilter): Promise<void>;
  saveEvaluation(input: EvaluationInput, id?: string): Promise<EvaluationDto | undefined>;
  saveDay(sessionDate: string, entries: Omit<EvaluationInput, "sessionDate">[]): Promise<boolean>;
  deleteEvaluation(id: string): Promise<boolean>;
  /** Reload everything already on screen after a change. */
  refreshAll(): Promise<void>;
}

export const createEvaluationsSlice: StateCreator<SopStore, [], [], EvaluationsSlice> = (set, get) => ({
  lists: {},
  reports: {},

  async loadEvaluations(filter) {
    const key = filterKey(filter);
    const prev = get().lists[key];
    set({ lists: { ...get().lists, [key]: { filter, data: prev?.data ?? [], status: prev?.data.length ? "ready" : "loading", error: null } } });
    try {
      const data = await api.get<EvaluationDto[]>("/sop/evaluations", { ...filter });
      set({ lists: { ...get().lists, [key]: { filter, data, status: "ready", error: null } } });
    } catch (err) {
      set({ lists: { ...get().lists, [key]: { filter, data: prev?.data ?? [], status: "error", error: errorMessage(err) } } });
    }
  },

  async loadReport(filter) {
    const key = filterKey(filter);
    const prev = get().reports[key];
    set({ reports: { ...get().reports, [key]: { filter, data: prev?.data ?? null, status: prev?.data ? "ready" : "loading", error: null } } });
    try {
      const data = await api.get<EvaluationReportDto>("/sop/evaluations/report", { ...filter });
      set({ reports: { ...get().reports, [key]: { filter, data, status: "ready", error: null } } });
    } catch (err) {
      set({ reports: { ...get().reports, [key]: { filter, data: prev?.data ?? null, status: "error", error: errorMessage(err) } } });
    }
  },

  async saveEvaluation(input, id) {
    const { userId, ...rest } = input;
    const saved = await handleRequest(
      () => (id ? api.put<EvaluationDto>(`/sop/evaluations/${id}`, rest) : api.post<EvaluationDto>("/sop/evaluations", input)),
      id ? "Session updated" : "Session saved",
    );
    if (saved) void get().refreshAll();
    void userId;
    return saved;
  },

  async saveDay(sessionDate, entries) {
    const saved = await handleRequest(
      () => api.post<EvaluationDto[]>("/sop/evaluations/bulk", { sessionDate, entries }),
      `Saved ${entries.length} session${entries.length === 1 ? "" : "s"}`,
    );
    if (saved) void get().refreshAll();
    return Boolean(saved);
  },

  async deleteEvaluation(id) {
    const ok = await handleRequest(() => api.delete(`/sop/evaluations/${id}`), "Session deleted");
    if (ok) void get().refreshAll();
    return Boolean(ok);
  },

  async refreshAll() {
    await Promise.all([
      ...Object.values(get().lists).map((l) => get().loadEvaluations(l.filter)),
      ...Object.values(get().reports).map((r) => get().loadReport(r.filter)),
    ]);
  },
});
