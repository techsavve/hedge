"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { EmptyState, Loaded } from "@/components/ui/states";
import { useIsAdmin } from "@/datasource/auth";
import { usePilots } from "@/datasource/team";
import { useMtAccounts } from "@/datasource/trading";
import { plural } from "@/lib/format";
import { AccountCard } from "./widget/list/account-card";
import { AccountFormModal } from "./widget/list/account-form-modal";

/** MetaTrader accounts: every account for admins (filterable), a pilot's own for pilots. */
export function MtAccountsGrid({ pilotId, compact }: { pilotId?: string; compact?: boolean }) {
  const isAdmin = useIsAdmin();
  const [pilot, setPilot] = useState(pilotId ?? "");
  const list = useMtAccounts(pilotId ?? pilot);
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="tabular text-sm text-muted-foreground">{list.status === "ready" ? plural(list.data.length, "account") : ""}</p>
          <div className="flex flex-wrap items-center gap-2">
            {!pilotId && <AdminPilotFilter value={pilot} onChange={setPilot} />}
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden /> New account
            </Button>
          </div>
        </div>
      )}
      <Loaded
        status={list.status}
        error={list.error}
        empty={!list.data.length}
        onRetry={list.reload}
        emptyState={
          <Card>
            <EmptyState
              title="No MetaTrader accounts"
              body={isAdmin ? "Add an account and assign it to a pilot. It shows up on their dashboard." : "A desk admin will add your account here once it’s set up."}
            />
          </Card>
        }
      >
        <div className={`grid gap-4 sm:grid-cols-2 ${compact ? "xl:grid-cols-2" : "xl:grid-cols-3"}`}>
          {list.data.map((a) => (
            <AccountCard key={a.id} account={a} showPilot={isAdmin && !pilotId} />
          ))}
        </div>
      </Loaded>
      {isAdmin && <CreateModal open={creating} onClose={() => setCreating(false)} pilotId={pilotId ?? (pilot || undefined)} save={list.saveAccount} />}
    </div>
  );
}

function AdminPilotFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const pilots = usePilots();
  return (
    <Select aria-label="Pilot" value={value} onChange={(e) => onChange(e.target.value)} className="w-48">
      <option value="">All pilots</option>
      {pilots.data.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </Select>
  );
}

function CreateModal({ open, onClose, pilotId, save }: { open: boolean; onClose: () => void; pilotId?: string; save: ReturnType<typeof useMtAccounts>["saveAccount"] }) {
  const pilots = usePilots();
  return <AccountFormModal open={open} onClose={onClose} editing={null} pilots={pilots.data} defaultPilotId={pilotId} onSave={(input) => save(input)} />;
}
