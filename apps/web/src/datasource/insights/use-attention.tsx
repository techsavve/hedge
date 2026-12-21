"use client";

import { useMemo } from "react";
import { useReport, type EvaluationFilter } from "../sop";
import { useUsers } from "../team";
import { useMtAccounts } from "../trading";
import { buildAttention, type AttentionItem } from "./attention";

const ALL: EvaluationFilter = {};

/** Attention items for a pilot (their own data) — no admin-only endpoints touched. */
export function usePilotAttention(filter: EvaluationFilter = ALL): { items: AttentionItem[]; loading: boolean } {
  const report = useReport(filter);
  const accounts = useMtAccounts();
  const items = useMemo(() => buildAttention({ report: report.data, accounts: accounts.data, isAdmin: false }), [report.data, accounts.data]);
  return { items, loading: report.status === "loading" || accounts.status === "loading" };
}

/** Attention items across the desk; only mount for admins (it loads the user list). */
export function useDeskAttention(filter: EvaluationFilter = ALL): { items: AttentionItem[]; loading: boolean } {
  const report = useReport(filter);
  const accounts = useMtAccounts();
  const { users } = useUsers();
  const items = useMemo(
    () => buildAttention({ report: report.data, accounts: accounts.data, users: users.data, isAdmin: true }),
    [report.data, accounts.data, users.data],
  );
  return { items, loading: report.status === "loading" || accounts.status === "loading" || users.status === "loading" };
}
