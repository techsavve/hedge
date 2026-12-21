"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import type { UpdateUserInput, UserDto } from "@/datasource/team";

export function EditUserModal({ user, onClose, onSave, isSelf }: { user: UserDto | null; onClose: () => void; onSave: (id: string, input: UpdateUserInput) => Promise<unknown>; isSelf: boolean }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<"admin" | "pilot">("pilot");
  const [accountCode, setAccountCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setRole(user.role);
      setAccountCode(user.accountCode ?? "");
    }
  }, [user]);

  async function submit() {
    if (!user) return;
    setBusy(true);
    const ok = await onSave(user.id, { name: name.trim(), role, accountCode: accountCode.trim() || null });
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Dialog
      open={Boolean(user)}
      onClose={onClose}
      title="Edit user"
      description={user?.email}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Role" hint={isSelf ? "You can’t change your own role." : undefined}>
          <Select value={role} onChange={(e) => setRole(e.target.value as "admin" | "pilot")} disabled={isSelf}>
            <option value="pilot">Pilot</option>
            <option value="admin">Admin</option>
          </Select>
        </Field>
        <Field label="Account ID">
          <Input value={accountCode} onChange={(e) => setAccountCode(e.target.value)} maxLength={32} placeholder="CIS-P05" />
        </Field>
      </div>
    </Dialog>
  );
}
