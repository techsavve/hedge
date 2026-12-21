"use client";

import { Ban, Check, KeyRound, LayoutDashboard, Mail, MailCheck, MailWarning, MoreHorizontal, Pencil, RotateCcw, Trash2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { MenuButton } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Loaded } from "@/components/ui/states";
import { useCurrentUser } from "@/datasource/auth";
import { useUsers, type InviteResultDto, type PasswordResetResultDto, type UserDto } from "@/datasource/team";
import { cn } from "@/lib/cn";
import { EditUserModal } from "./widget/list/edit-user-modal";
import { CopyLink, InviteModal, InviteResult } from "./widget/list/invite-modal";

const STATUS = {
  active: { tone: "good", icon: Check, label: "Active" },
  invited: { tone: "primary", icon: Mail, label: "Invited" },
  disabled: { tone: "neutral", icon: Ban, label: "Disabled" },
} as const;

type Tab = "all" | "pilot" | "admin" | "invited" | "disabled";

const fmtWhen = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Never";

/** The desk's user directory: invite, resend, reset password, edit, disable, delete. */
export function UsersManager() {
  const me = useCurrentUser();
  const router = useRouter();
  const params = useSearchParams();
  const { users, loadUsers, inviteUser, resendInvite, sendPasswordReset, updateUser, deleteUser } = useUsers();
  const [tab, setTab] = useState<Tab>("all");
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<UserDto | null>(null);
  const [confirm, setConfirm] = useState<{
    kind: "disable" | "delete";
    user: UserDto;
  } | null>(null);
  const [resent, setResent] = useState<InviteResultDto | null>(null);
  const [reset, setReset] = useState<{
    user: UserDto;
    result: PasswordResetResultDto;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<{
    user: UserDto;
    top: number;
    right: number;
  } | null>(null);

  // `?invite=1` (from the command palette) opens the invite dialog once.
  useEffect(() => {
    if (params.get("invite") === "1") {
      setInviting(true);
      router.replace("/users");
    }
  }, [params, router]);

  const all = users.data;
  const count = (t: Tab) => (t === "all" ? all.length : t === "pilot" || t === "admin" ? all.filter((u) => u.role === t).length : all.filter((u) => u.status === t).length);
  const rows = tab === "all" ? all : tab === "pilot" || tab === "admin" ? all.filter((u) => u.role === tab) : all.filter((u) => u.status === tab);

  const columns: Column<UserDto>[] = [
    {
      id: "name",
      header: "Name",
      sort: (u) => u.name,
      csv: (u) => u.name,
      cell: (u) => (
        <div className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full border bg-muted text-[11px] font-semibold text-muted-foreground" aria-hidden>
            {initials(u.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {u.role === "pilot" ? (
                <Link href={`/pilots/${u.id}`} className="underline-offset-4 hover:text-primary hover:underline">
                  {u.name}
                </Link>
              ) : (
                u.name
              )}
              {u.id === me.id && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}
            </p>
            <p className="truncate text-xs text-muted-foreground">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "email",
      header: "Email",
      csv: (u) => u.email,
      cell: () => null,
      csvOnly: true,
    },
    {
      id: "role",
      header: "Role",
      sort: (u) => u.role,
      csv: (u) => u.role,
      cell: (u) => <span className="text-[13px]">{u.role === "admin" ? "Admin" : "Pilot"}</span>,
    },
    {
      id: "code",
      header: "Account ID",
      sort: (u) => u.accountCode,
      csv: (u) => u.accountCode,
      cell: (u) => <span className="font-mono text-[13px] text-muted-foreground">{u.accountCode ?? "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      sort: (u) => u.status,
      csv: (u) => u.status,
      cell: (u) => (
        <Badge tone={STATUS[u.status].tone} icon={STATUS[u.status].icon}>
          {STATUS[u.status].label}
        </Badge>
      ),
    },
    {
      id: "login",
      header: "Last sign-in",
      sort: (u) => u.lastLoginAt ?? "",
      csv: (u) => u.lastLoginAt,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (u) => fmtWhen(u.lastLoginAt),
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      headerClassName: "w-12",
      className: "text-right",
      cell: (u) => (
        <button
          type="button"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenu(
              menu?.user.id === u.id
                ? null
                : {
                    user: u,
                    top: r.bottom + 4,
                    right: window.innerWidth - r.right,
                  },
            );
          }}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={`Actions for ${u.name}`}
          aria-haspopup="menu"
          aria-expanded={menu?.user.id === u.id}
        >
          <MoreHorizontal className="size-4" />
        </button>
      ),
    },
  ];

  const act = (fn: () => void) => () => (setMenu(null), fn());

  return (
    <>
      <PageHeader
        title="Users & access"
        meta="Everyone joins by email invitation. Pilots see only their own data."
        actions={
          <Button onClick={() => setInviting(true)}>
            <UserPlus aria-hidden /> Invite user
          </Button>
        }
      />

      <Card padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-4">
          <Segmented
            label="Filter users"
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: "All", count: count("all") },
              { value: "pilot", label: "Pilots", count: count("pilot") },
              { value: "admin", label: "Admins", count: count("admin") },
              { value: "invited", label: "Invited", count: count("invited") },
              {
                value: "disabled",
                label: "Disabled",
                count: count("disabled"),
              },
            ]}
          />
        </div>
        <Loaded
          status={users.status}
          error={users.error}
          empty={!all.length}
          onRetry={loadUsers}
          emptyState={<p className="border-t px-5 py-12 text-center text-sm text-muted-foreground">No users yet. Invite a pilot to get started.</p>}
        >
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(u) => u.id}
            initialSort={{ id: "name", dir: "asc" }}
            search={(u) => `${u.name} ${u.email} ${u.accountCode ?? ""}`}
            searchPlaceholder="Search name, email or ID"
            exportName="users"
            empty="No users in this view."
          />
        </Loaded>
      </Card>

      {menu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
          <div
            style={{ top: menu.top, right: menu.right }}
            className="fixed z-40 flex w-56 flex-col rounded-lg border bg-popover p-1 text-left shadow-[0_12px_32px_-12px_rgb(24_27_33/0.28)]"
            role="menu"
          >
            {menu.user.role === "pilot" && (
              <Link href={`/pilots/${menu.user.id}`} role="menuitem" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground hover:bg-muted">
                <LayoutDashboard className="size-4 text-muted-foreground" aria-hidden /> View dashboard
              </Link>
            )}
            <MenuButton icon={Pencil} onClick={act(() => setEditing(menu.user))}>
              Edit details
            </MenuButton>
            {menu.user.status === "invited" && (
              <MenuButton
                icon={Mail}
                onClick={act(async () => {
                  const r = await resendInvite(menu.user.id);
                  if (r) setResent(r);
                })}
              >
                Resend invitation
              </MenuButton>
            )}
            {menu.user.status === "active" && (
              <MenuButton
                icon={KeyRound}
                onClick={act(async () => {
                  const u = menu.user;
                  const r = await sendPasswordReset(u.id);
                  if (r) setReset({ user: u, result: r });
                })}
              >
                Send password reset
              </MenuButton>
            )}
            {menu.user.status === "disabled" && (
              <MenuButton icon={RotateCcw} onClick={act(() => void updateUser(menu.user.id, { status: "active" }))}>
                Re-enable access
              </MenuButton>
            )}
            {menu.user.status === "active" && menu.user.id !== me.id && (
              <MenuButton icon={Ban} onClick={act(() => setConfirm({ kind: "disable", user: menu.user }))}>
                Disable access
              </MenuButton>
            )}
            {menu.user.id !== me.id && (
              <div className="mt-1 border-t pt-1">
                <MenuButton icon={Trash2} danger onClick={act(() => setConfirm({ kind: "delete", user: menu.user }))}>
                  Delete user
                </MenuButton>
              </div>
            )}
          </div>
        </>
      )}

      <InviteModal open={inviting} onClose={() => setInviting(false)} onInvite={inviteUser} />
      <EditUserModal user={editing} onClose={() => setEditing(null)} onSave={updateUser} isSelf={editing?.id === me.id} />
      <Dialog
        open={Boolean(resent)}
        onClose={() => setResent(null)}
        title="New invitation issued"
        description="The previous link no longer works."
        footer={<Button onClick={() => setResent(null)}>Done</Button>}
      >
        {resent && <InviteResult result={resent} />}
      </Dialog>
      <Dialog
        open={Boolean(reset)}
        onClose={() => setReset(null)}
        title="Password reset link issued"
        description="Earlier reset links for this user no longer work."
        footer={<Button onClick={() => setReset(null)}>Done</Button>}
      >
        {reset && (
          <div className="flex flex-col gap-3">
            <div
              className={cn(
                "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm",
                reset.result.emailSent ? "border-good/25 bg-good-soft text-good-text" : "border-warning/35 bg-warning-soft text-warning-text",
              )}
            >
              {reset.result.emailSent ? <MailCheck className="mt-0.5 size-4 shrink-0" /> : <MailWarning className="mt-0.5 size-4 shrink-0" />}
              <p>
                {reset.result.emailSent
                  ? `Reset link emailed to ${reset.user.email}.`
                  : `Email isn’t configured, so nothing was sent. Share this link with ${reset.user.name} directly.`}
              </p>
            </div>
            <Field label="Reset link" hint="Works once and expires in 1 hour. Anyone with it can set this account’s password, so share it privately.">
              <CopyLink url={reset.result.resetUrl} />
            </Field>
          </div>
        )}
      </Dialog>
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        busy={busy}
        confirmLabel={confirm?.kind === "delete" ? "Delete user" : "Disable access"}
        title={confirm?.kind === "delete" ? `Delete ${confirm.user.name}?` : `Disable ${confirm?.user.name}?`}
        body={
          confirm?.kind === "delete"
            ? "Their account, every SOP session logged for them and their MetaTrader accounts are permanently deleted. This can’t be undone. Disable them instead to keep the history."
            : "They’re signed out everywhere and can’t sign in until re-enabled. Their sessions and accounts are kept."
        }
        onConfirm={async () => {
          if (!confirm) return;
          setBusy(true);
          if (confirm.kind === "delete") await deleteUser(confirm.user.id);
          else await updateUser(confirm.user.id, { status: "disabled" });
          setBusy(false);
          setConfirm(null);
        }}
      />
    </>
  );
}

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? (p.at(-1)?.[0] ?? "") : "")).toUpperCase();
}
