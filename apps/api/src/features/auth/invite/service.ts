import { invitesRepo, sessionsRepo, usersRepo, withTransaction, type InviteRecord, type UserRecord } from "@hedge/db";
import type { InviteInfoDto } from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { hashPassword, hashToken } from "../../../lib/crypto.ts";
import { HttpError } from "../../../lib/http.ts";
import { sessionService, type IssuedSession } from "../session/service.ts";
import type { AcceptInviteBody } from "./dto.ts";

export function inviteService(deps: Deps) {
  const sessions = sessionService(deps);

  /** A usable invite and its user, or a 404/410 that says why not. */
  async function resolve(token: string): Promise<{ invite: InviteRecord; user: UserRecord }> {
    const invite = await invitesRepo.findByTokenHash(deps.db, hashToken(token));
    const user = invite ? await usersRepo.findById(deps.db, invite.userId) : null;
    if (!invite || !user) throw new HttpError(404, "this invite link is not valid");
    if (invite.acceptedAt || user.status === "active") throw new HttpError(410, "this invite was already used — sign in instead", "invite_used");
    if (user.status === "disabled") throw new HttpError(410, "this account has been disabled", "account_disabled");
    if (invite.expiresAt.getTime() <= Date.now()) throw new HttpError(410, "this invite has expired — ask an admin for a new one", "invite_expired");
    return { invite, user };
  }

  return {
    async lookup(token: string): Promise<InviteInfoDto> {
      const { invite, user } = await resolve(token);
      return { email: user.email, name: user.name, role: user.role, expiresAt: invite.expiresAt.toISOString() };
    },

    /** Sets the password, activates the account and signs the user in. */
    async accept(token: string, body: AcceptInviteBody): Promise<{ user: UserRecord; session: IssuedSession }> {
      const { invite, user } = await resolve(token);
      const passwordHash = await hashPassword(body.password);
      return withTransaction(deps.db, async (tx) => {
        await invitesRepo.markAccepted(tx, invite.id);
        await sessionsRepo.deleteForUser(tx, user.id);
        const updated = await usersRepo.update(tx, user.id, {
          passwordHash,
          status: "active",
          ...(body.name ? { name: body.name } : {}),
        });
        const session = await sessions.issue(tx, user.id);
        deps.log.info({ user_id: user.id }, "invite accepted");
        return { user: updated!, session };
      });
    },
  };
}
