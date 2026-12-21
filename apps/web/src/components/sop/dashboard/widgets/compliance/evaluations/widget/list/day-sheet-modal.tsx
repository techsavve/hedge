"use client";

import { complianceScore, OUTCOME_LABELS, OUTCOMES } from "@hedge/shared";
import { Newspaper } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import type { Outcome, SopRuleDto } from "@/datasource/sop";
import type { UserDto } from "@/datasource/team";

interface Row {
  userId: string;
  outcome: Outcome;
  passed: Record<string, boolean>;
}

/** The whole desk for one day, like a row-block of the spreadsheet. */
export function DaySheetModal({
  open,
  onClose,
  rules,
  pilots,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  rules: SopRuleDto[];
  pilots: UserDto[];
  onSave: (date: string, entries: { userId: string; outcome: Outcome; checks: { key: string; passed: boolean }[] }[]) => Promise<boolean>;
}) {
  const active = rules.filter((r) => r.active);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRows(pilots.map((p) => ({ userId: p.id, outcome: "no_trade", passed: Object.fromEntries(active.map((r) => [r.key, true])) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pilots, rules]);

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const newsDay = () => setRows((rs) => rs.map((r) => ({ ...r, outcome: "news", passed: Object.fromEntries(active.map((x) => [x.key, false])) })));

  async function submit() {
    setBusy(true);
    const ok = await onSave(
      date,
      rows.map((r) => ({ userId: r.userId, outcome: r.outcome, checks: active.map((x) => ({ key: x.key, passed: r.passed[x.key] ?? false })) })),
    );
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title="Day sheet"
      description="Log every pilot for one day. Sessions already logged that day are replaced."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!rows.length || !active.length}>
            Save {rows.length} session{rows.length === 1 ? "" : "s"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Session date" className="w-48">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Button variant="secondary" onClick={newsDay}>
            <Newspaper className="size-4" aria-hidden /> Mark as news day
          </Button>
        </div>
        {!active.length ? (
          <p className="text-sm text-muted-foreground">Add SOP rules under “SOP checklist” first.</p>
        ) : !pilots.length ? (
          <p className="text-sm text-muted-foreground">Invite pilots first.</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-muted-foreground">Pilot</th>
                  {active.map((r) => (
                    <th key={r.key} className="px-1 py-1.5 align-bottom text-xs font-medium text-muted-foreground" title={r.label}>
                      <span className="mx-auto block max-h-32 overflow-hidden [writing-mode:vertical-rl] rotate-180">{r.label}</span>
                    </th>
                  ))}
                  <th className="px-2 py-1.5 text-left text-xs font-medium text-muted-foreground">Outcome</th>
                  <th className="px-2 py-1.5 text-right text-xs font-medium text-muted-foreground">Score</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const pilot = pilots.find((p) => p.id === row.userId)!;
                  const score = complianceScore(active.map((x) => ({ passed: row.passed[x.key] ?? false })));
                  return (
                    <tr key={row.userId} className="border-t border-border">
                      <td className="px-2 py-1.5 whitespace-nowrap">
                        {pilot.name}
                        {pilot.accountCode && <span className="ml-1.5 text-xs text-muted-foreground">{pilot.accountCode}</span>}
                      </td>
                      {active.map((x) => (
                        <td key={x.key} className="px-1 text-center">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--good)]"
                            checked={row.passed[x.key] ?? false}
                            onChange={(e) => update(i, { passed: { ...row.passed, [x.key]: e.target.checked } })}
                            aria-label={`${pilot.name}: ${x.label}`}
                          />
                        </td>
                      ))}
                      <td className="px-2 py-1">
                        <Select value={row.outcome} onChange={(e) => update(i, { outcome: e.target.value as Outcome })} className="h-8 min-w-28" aria-label={`${pilot.name} outcome`}>
                          {OUTCOMES.map((o) => (
                            <option key={o} value={o}>
                              {OUTCOME_LABELS[o]}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="tabular px-2 text-right">{score.toFixed(2)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Dialog>
  );
}
