"use client";

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { filterKey, type EvaluationFilter } from "./sop.type";
import { useSopStore } from "./sop.slice";

export function useRules() {
  const state = useSopStore(
    useShallow((s) => ({
      rules: s.rules,
      loadRules: s.loadRules,
      createRule: s.createRule,
      updateRule: s.updateRule,
      deleteRule: s.deleteRule,
      moveRule: s.moveRule,
    })),
  );
  useEffect(() => {
    if (useSopStore.getState().rules.status === "idle") void useSopStore.getState().loadRules();
  }, []);
  return state;
}

/** Evaluations matching the filter, (re)loaded whenever the filter changes. */
export function useEvaluations(filter: EvaluationFilter) {
  const key = filterKey(filter);
  const stable = useMemo(() => filter, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const entry = useSopStore((s) => s.lists[key]);
  const actions = useSopStore(
    useShallow((s) => ({ saveEvaluation: s.saveEvaluation, saveDay: s.saveDay, deleteEvaluation: s.deleteEvaluation })),
  );
  useEffect(() => {
    void useSopStore.getState().loadEvaluations(stable);
  }, [stable]);
  return {
    status: entry?.status ?? "loading",
    data: entry?.data ?? [],
    error: entry?.error ?? null,
    reload: () => useSopStore.getState().loadEvaluations(stable),
    ...actions,
  };
}

/** Save / delete actions without loading anything. */
export function useEvaluationActions() {
  return useSopStore(useShallow((s) => ({ saveEvaluation: s.saveEvaluation, saveDay: s.saveDay, deleteEvaluation: s.deleteEvaluation })));
}

/** Summary, per-pilot, per-rule and per-day figures for the filter. */
export function useReport(filter: EvaluationFilter) {
  const key = filterKey(filter);
  const stable = useMemo(() => filter, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const entry = useSopStore((s) => s.reports[key]);
  useEffect(() => {
    void useSopStore.getState().loadReport(stable);
  }, [stable]);
  return {
    status: entry?.status ?? "loading",
    data: entry?.data ?? null,
    error: entry?.error ?? null,
    reload: () => useSopStore.getState().loadReport(stable),
  };
}
