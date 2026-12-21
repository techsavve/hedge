"use client";

import { CalendarPlus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState, Loaded } from "@/components/ui/states";
import { useIsAdmin } from "@/datasource/auth";
import { useEvaluationActions, useEvaluations, useRules, type EvaluationDto, type EvaluationStatus } from "@/datasource/sop";
import { usePilots } from "@/datasource/team";
import { describeRange, resolveRange, type RangeId } from "@/lib/date-range";
import { DaySheetModal } from "./widget/list/day-sheet-modal";
import { EvaluationFormModal } from "./widget/list/evaluation-form-modal";
import { EvaluationTable } from "./widget/list/evaluation-table";

/**
 * The evaluation log. Admins filter by pilot and edit; pilots see only their own
 * sessions (the API enforces it). `pilotId` pins the log to one pilot.
 * Status is filtered on the client so each tab can show its count.
 */
export function EvaluationLog({ pilotId, initialRange = "all" }: { pilotId?: string; initialRange?: RangeId }) {
  const isAdmin = useIsAdmin();
  const [rangeId, setRangeId] = useState<RangeId>(initialRange);
  const [pilot, setPilot] = useState(pilotId ?? "");
  const [status, setStatus] = useState<EvaluationStatus | "all">("all");
  const range = resolveRange(rangeId);
  const filter = { from: range.from, to: range.to, userId: pilotId ?? (pilot || undefined) };
  const list = useEvaluations(filter);
  const count = (s: EvaluationStatus) => list.data.filter((e) => e.status === s).length;
  const rows = status === "all" ? list.data : list.data.filter((e) => e.status === status);

  return (
    <section className="min-w-0 rounded-xl border bg-card shadow-card">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">Evaluation log</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{describeRange(range)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker value={rangeId} onChange={setRangeId} />
          {isAdmin && <AdminActions pilotId={pilotId} />}
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2 px-5 pb-4">
        <Segmented
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All", count: list.data.length },
            { value: "compliant", label: "Compliant", count: count("compliant") },
            { value: "breach", label: "Breach", count: count("breach") },
            { value: "pending", label: "Pending", count: count("pending") },
          ]}
        />
        {isAdmin && !pilotId && <PilotPicker value={pilot} onChange={setPilot} />}
      </div>
      <Loaded
        status={list.status}
        error={list.error}
        empty={list.data.length === 0}
        onRetry={list.reload}
        emptyState={
          <div className="border-t">
            <EmptyState title="No sessions in this period" body={isAdmin ? "Log a session, or pick a longer range." : "Nothing logged for you in this period."} />
          </div>
        }
      >
        {isAdmin ? <AdminTable rows={rows} showPilot={!pilotId} /> : <EvaluationTable rows={rows} showPilot={false} />}
      </Loaded>
    </section>
  );
}

function PilotPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const pilots = usePilots();
  return (
    <Select aria-label="Pilot" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-48">
      <option value="">All pilots</option>
      {pilots.data.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </Select>
  );
}

function AdminActions({ pilotId }: { pilotId?: string }) {
  const { rules } = useRules();
  const pilots = usePilots();
  const { saveEvaluation, saveDay } = useEvaluationActions();
  const [form, setForm] = useState(false);
  const [sheet, setSheet] = useState(false);
  return (
    <>
      {!pilotId && (
        <Button variant="secondary" onClick={() => setSheet(true)}>
          <CalendarPlus aria-hidden /> Day sheet
        </Button>
      )}
      <Button onClick={() => setForm(true)}>
        <Plus aria-hidden /> Log session
      </Button>
      <EvaluationFormModal open={form} onClose={() => setForm(false)} editing={null} rules={rules.data} pilots={pilots.data} defaultPilotId={pilotId} onSave={(input) => saveEvaluation(input)} />
      <DaySheetModal open={sheet} onClose={() => setSheet(false)} rules={rules.data} pilots={pilots.data} onSave={(d, entries) => saveDay(d, entries)} />
    </>
  );
}

function AdminTable({ rows, showPilot }: { rows: EvaluationDto[]; showPilot: boolean }) {
  const { rules } = useRules();
  const pilots = usePilots();
  const { saveEvaluation, deleteEvaluation } = useEvaluationActions();
  const [editing, setEditing] = useState<EvaluationDto | null>(null);
  const [deleting, setDeleting] = useState<EvaluationDto | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <EvaluationTable rows={rows} showPilot={showPilot} onEdit={setEditing} onDelete={setDeleting} />
      <EvaluationFormModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        editing={editing}
        rules={rules.data}
        pilots={pilots.data}
        onSave={(input, id) => saveEvaluation(input, id)}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        busy={busy}
        title="Delete this session?"
        body={
          deleting && (
            <>
              <strong className="text-foreground">{deleting.pilotName}</strong>’s session on <strong className="text-foreground">{deleting.sessionDate}</strong> will be removed
              from the log and from every compliance figure. This can’t be undone.
            </>
          )
        }
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          await deleteEvaluation(deleting.id);
          setBusy(false);
          setDeleting(null);
        }}
      />
    </>
  );
}
