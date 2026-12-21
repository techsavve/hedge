"use client";

import { complianceScore, evaluationStatus, OUTCOME_LABELS, OUTCOMES } from "@hedge/shared";
import { clsx } from "clsx";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import type { EvaluationDto, Outcome, SopRuleDto } from "@/datasource/sop";
import type { UserDto } from "@/datasource/team";
import { StatusBadge } from "../../../../_shared/badges";

const today = () => new Date().toISOString().slice(0, 10);

/** Add or edit one pilot's session. Score and status preview live, the server computes the real ones. */
export function EvaluationFormModal({
  open,
  onClose,
  editing,
  rules,
  pilots,
  defaultPilotId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  editing: EvaluationDto | null;
  rules: SopRuleDto[];
  pilots: UserDto[];
  defaultPilotId?: string;
  onSave: (input: { userId: string; sessionDate: string; outcome: Outcome; checks: { key: string; passed: boolean }[]; notes: string | null }, id?: string) => Promise<unknown>;
}) {
  const [userId, setUserId] = useState("");
  const [date, setDate] = useState(today());
  const [outcome, setOutcome] = useState<Outcome>("no_trade");
  const [checks, setChecks] = useState<{ key: string; label: string; passed: boolean }[]>([]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setUserId(editing.userId);
      setDate(editing.sessionDate);
      setOutcome(editing.outcome);
      // Keep the session's own checks, and offer any active rule added since.
      const extra = rules.filter((r) => r.active && !editing.checks.some((c) => c.key === r.key)).map((r) => ({ key: r.key, label: r.label, passed: false }));
      setChecks([...editing.checks, ...extra]);
      setNotes(editing.notes ?? "");
    } else {
      setUserId(defaultPilotId ?? pilots[0]?.id ?? "");
      setDate(today());
      setOutcome("no_trade");
      setChecks(rules.filter((r) => r.active).map((r) => ({ key: r.key, label: r.label, passed: true })));
      setNotes("");
    }
  }, [open, editing, rules, pilots, defaultPilotId]);

  const score = useMemo(() => complianceScore(checks), [checks]);
  const status = evaluationStatus(outcome, score);
  const setAll = (passed: boolean) => setChecks((cs) => cs.map((c) => ({ ...c, passed })));

  async function submit() {
    if (!userId) return setError("Pick a pilot.");
    if (!checks.length) return setError("There are no SOP rules yet — add them under SOP checklist.");
    setBusy(true);
    const saved = await onSave({ userId, sessionDate: date, outcome, checks: checks.map(({ key, passed }) => ({ key, passed })), notes: notes.trim() || null }, editing?.id);
    setBusy(false);
    if (saved) onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? "Edit session" : "Log a session"}
      description={editing ? `${editing.pilotName} · ${editing.sessionDate}` : "Logging the same pilot and date again replaces that session."}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            {editing ? "Save changes" : "Save session"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <FormError message={error} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Pilot">
            <Select value={userId} onChange={(e) => setUserId(e.target.value)} disabled={Boolean(editing)}>
              {pilots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.accountCode ? ` (${p.accountCode})` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Session date">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Outcome" hint={outcome === "news" ? "News days are marked pending, whatever the checks." : undefined}>
            <Select value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)}>
              {OUTCOMES.map((o) => (
                <option key={o} value={o}>
                  {OUTCOME_LABELS[o]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted-foreground">SOP checks</p>
            <div className="flex items-center gap-3">
              <span className="tabular text-sm text-muted-foreground">
                Score <strong className="text-foreground">{score.toFixed(2)}%</strong>
              </span>
              <StatusBadge status={status} />
              <Button size="sm" variant="ghost" onClick={() => setAll(true)}>
                All pass
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAll(false)}>
                All fail
              </Button>
            </div>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {checks.map((c, i) => (
              <div key={c.key} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-1.5">
                <span className="text-sm text-foreground">{c.label}</span>
                <div className="flex overflow-hidden rounded-md border border-border text-xs" role="group" aria-label={c.label}>
                  {[true, false].map((v) => (
                    <button
                      key={String(v)}
                      type="button"
                      aria-pressed={c.passed === v}
                      onClick={() => setChecks((cs) => cs.map((x, j) => (j === i ? { ...x, passed: v } : x)))}
                      className={clsx(
                        "px-2.5 py-1 font-medium transition",
                        c.passed === v ? (v ? "bg-good-soft text-good-text" : "bg-critical-soft text-critical-text") : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {v ? "Pass" : "Fail"}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Field label="Notes (optional)">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Context for the pilot, e.g. which rule was broken and why" />
        </Field>
      </div>
    </Dialog>
  );
}
