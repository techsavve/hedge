import { invitesRepo, isUniqueViolation, sessionsRepo, usersRepo, withTransaction, type UserRecord } from "@hedge/db";
import type { InviteResultDto, PasswordResetResultDto, UserDto } from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { newToken } from "../../../lib/crypto.ts";
import { HttpError } from "../../../lib/http.ts";
import { passwordService } from "../../auth/password/service.ts";
import type { Actor } from "../../../middleware/auth.ts";
import { toUserDto, type InviteUserBody, type UpdateUserBody } from "./dto.ts";
import { inviteEmail } from "./invite-email.ts";

export function usersService(deps: Deps) {
  const { config } = deps;
  const passwords = passwordService(deps);

  async function nextAccountCode(): Promise<string> {
    const n = (await usersRepo.maxAccountNumber(deps.db, config.ACCOUNT_CODE_PREFIX)) + 1;
    return `${config.ACCOUNT_CODE_PREFIX}${String(n).padStart(2, "0")}`;
  }

  /** Creates a fresh invite token for an invited user and emails it. */
  async function sendInvite(user: UserRecord, actor: Actor): Promise<InviteResultDto> {
    const { token, hash } = newToken();
    const expiresAt = new Date(Date.now() + config.INVITE_TTL_HOURS * 3_600_000);
    await invitesRepo.create(deps.db, { userId: user.id, tokenHash: hash, createdBy: actor.id, expiresAt });
    const inviteUrl = `${config.WEB_URL.replace(/\/$/, "")}/invite/${token}`;

    let emailSent = false;
    if (deps.mailer) {
      try {
        await deps.mailer.send(
          inviteEmail({ to: user.email, name: user.name, role: user.role, company: config.COMPANY_NAME, inviter: actor.name, url: inviteUrl, expiresAt }),
        );
        // The console adapter only prints the email (local dev): say so, so the admin shares the link.
        emailSent = deps.mailer.kind !== "console";
      } catch (err) {
        // The invite still exists; the admin can copy the link or resend.
        deps.log.warn({ user_id: user.id, err: String((err as Error).message) }, "invite email failed");
      }
    }
    deps.log.info({ user_id: user.id, by: actor.id, email_sent: emailSent }, "invite issued");
    return { user: toUserDto(user), inviteUrl, emailSent };
  }

  async function mustFind(id: string): Promise<UserRecord> {
    const user = await usersRepo.findById(deps.db, id);
    if (!user) throw new HttpError(404, "user not found");
    return user;
  }

  return {
    async list(role?: "admin" | "pilot"): Promise<UserDto[]> {
      return (await usersRepo.list(deps.db, { role })).map(toUserDto);
    },

    async get(id: string): Promise<UserDto> {
      return toUserDto(await mustFind(id));
    },

    async invite(body: InviteUserBody, actor: Actor): Promise<InviteResultDto> {
      const existing = await usersRepo.findByEmail(deps.db, body.email);
      if (existing) {
        if (existing.status !== "invited") throw new HttpError(409, "a user with this email already exists");
        return sendInvite(existing, actor); // inviting again = resend
      }
      const accountCode = body.accountCode || (body.role === "pilot" ? await nextAccountCode() : null);
      try {
        const user = await usersRepo.create(deps.db, { email: body.email, name: body.name, role: body.role, accountCode });
        return sendInvite(user, actor);
      } catch (err) {
        if (isUniqueViolation(err)) throw new HttpError(409, "that email or account code is already in use");
        throw err;
      }
    },

    async resendInvite(id: string, actor: Actor): Promise<InviteResultDto> {
      const user = await mustFind(id);
      if (user.status !== "invited") throw new HttpError(409, "this user has already accepted their invite");
      return sendInvite(user, actor);
    },

    /** Emails an active user a one-time link to choose a new password. */
    async passwordReset(id: string, actor: Actor): Promise<PasswordResetResultDto> {
      const user = await mustFind(id);
      if (user.status === "invited") throw new HttpError(409, "This user has not accepted their invite yet. Resend the invite instead.", "user_not_active");
      if (user.status === "disabled") throw new HttpError(409, "This account is disabled. Enable it before sending a reset link.", "user_not_active");
      return passwords.issue(user, actor);
    },

    async update(id: string, body: UpdateUserBody, actor: Actor): Promise<UserDto> {
      const user = await mustFind(id);
      if (user.id === actor.id && (body.role === "pilot" || body.status === "disabled")) {
        throw new HttpError(400, "you cannot demote or disable your own account");
      }
      if (body.status === "active" && user.status === "invited") {
        throw new HttpError(400, "an invited user becomes active by accepting their invite");
      }
      try {
        const updated = await withTransaction(deps.db, async (tx) => {
          const u = await usersRepo.update(tx, id, body);
          if (body.status === "disabled") await sessionsRepo.deleteForUser(tx, id);
          return u!;
        });
        return toUserDto(updated);
      } catch (err) {
        if (isUniqueViolation(err)) throw new HttpError(409, "that account code is already in use");
        throw err;
      }
    },

    async remove(id: string, actor: Actor): Promise<void> {
      if (id === actor.id) throw new HttpError(400, "you cannot delete your own account");
      await mustFind(id);
      await usersRepo.delete(deps.db, id);
      deps.log.info({ user_id: id, by: actor.id }, "user deleted");
    },
  };
}
