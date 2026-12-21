"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { EmptyState, Loaded } from "@/components/ui/states";
import { useRules, type SopRuleDto } from "@/datasource/sop";

/**
 * The SOP checklist every session is scored against. Editing it changes new
 * sessions only; logged sessions keep the checks they were scored on.
 */
export function RulesManager() {
  const { rules, loadRules, createRule, updateRule, deleteRule, moveRule } = useRules();
  const [label, setLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<SopRuleDto | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!label.trim()) return;
    setAdding(true);
    const ok = await createRule({ label: label.trim() });
    setAdding(false);
    if (ok) setLabel("");
  }

  const activeCount = rules.data.filter((r) => r.active).length;

  return (
    <div>
      <Card
        title={
          <>
            Checklist <span className="tabular ml-1 text-[13px] font-normal text-muted-foreground">{activeCount} active</span>
          </>
        }
        description="Changes apply to sessions logged from now on. Logged sessions keep the checks they were scored on."
        padded={false}
      >
        <div className="mt-4 border-t">
          <Loaded status={rules.status} error={rules.error} empty={!rules.data.length} onRetry={loadRules} emptyState={<EmptyState title="No rules yet" body="Add the first SOP rule below." />}>
            <ol className="divide-y">
              {rules.data.map((r, i) => (
                <RuleRow
                  key={r.id}
                  rule={r}
                  index={i}
                  last={i === rules.data.length - 1}
                  onRename={(l) => updateRule(r.id, { label: l })}
                  onToggle={() => updateRule(r.id, { active: !r.active })}
                  onMove={(d) => moveRule(r.id, d)}
                  onDelete={() => setDeleting(r)}
                />
              ))}
            </ol>
          </Loaded>
        </div>
        <form onSubmit={add} className="flex flex-col gap-2 rounded-b-xl border-t bg-muted/50 px-5 py-3.5 sm:flex-row sm:items-center">
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="New rule, e.g. Stop loss set before entry" maxLength={120} aria-label="New rule" />
          <Button type="submit" variant="secondary" loading={adding} disabled={!label.trim()}>
            <Plus aria-hidden /> Add rule
          </Button>
        </form>
      </Card>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        busy={busy}
        title="Delete this rule?"
        body={
          <>
            <strong className="text-foreground">{deleting?.label}</strong> will no longer appear on new sessions. Sessions already logged keep it and their scores don’t change.
            To pause a rule instead, switch it off.
          </>
        }
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          await deleteRule(deleting.id);
          setBusy(false);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function RuleRow({ rule, index, last, onRename, onToggle, onMove, onDelete }: {
  rule: SopRuleDto;
  index: number;
  last: boolean;
  onRename: (label: string) => void;
  onToggle: () => void;
  onMove: (d: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(rule.label);
  const commit = () => {
    const next = label.trim();
    if (next && next !== rule.label) onRename(next);
    else setLabel(rule.label);
  };
  return (
    <li className="flex flex-wrap items-center gap-3 py-2 pr-3 pl-5">
      <span className="tabular w-6 text-right text-xs text-muted-foreground">{index + 1}</span>
      <Input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        className={`h-8 min-w-0 flex-1 border-transparent bg-transparent shadow-none hover:border-input ${rule.active ? "" : "text-muted-foreground line-through"}`}
        aria-label={`Rule ${index + 1} name`}
      />
      <code className="hidden font-mono text-[11px] text-muted-foreground md:block">{rule.key}</code>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input type="checkbox" checked={rule.active} onChange={onToggle} className="size-4 accent-[var(--primary)]" />
        Active
      </label>
      <div className="flex items-center">
        <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30" aria-label="Move up">
          <ArrowUp className="size-4" />
        </button>
        <button type="button" disabled={last} onClick={() => onMove(1)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30" aria-label="Move down">
          <ArrowDown className="size-4" />
        </button>
        <button type="button" onClick={onDelete} className="rounded-md p-1.5 text-muted-foreground hover:bg-critical-soft hover:text-critical-text" aria-label={`Delete ${rule.label}`}>
          <Trash2 className="size-4" />
        </button>
      </div>
    </li>
  );
}
