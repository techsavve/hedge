import { passwordResetsRepo, sessionsRepo, usersRepo, withTransaction, type PasswordResetRecord, type UserRecord } from "@hedge/db";
import type { PasswordResetInfoDto, PasswordResetResultDto } from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { hashPassword, hashToken, newToken } from "../../../lib/crypto.ts";
import { HttpError } from "../../../lib/http.ts";
import type { Actor } from "../../../middleware/auth.ts";
import { sessionService, type IssuedSession } from "../session/service.ts";
import type { ForgotPasswordBody, ResetPasswordBody } from "./dto.ts";
import { resetEmail } from "./reset-email.ts";

export function passwordService(deps: Deps) {
  const { config } = deps;
  const sessions = sessionService(deps);

  /** Stores a fresh reset (replacing any unused one) and returns the link. Only the token's hash is kept. */
  async function createLink(userId: string): Promise<{ resetUrl: string; expiresAt: Date }> {
    const { token, hash } = newToken();
    const expiresAt = new Date(Date.now() + config.RESET_TTL_MINUTES * 60_000);
    await passwordResetsRepo.create(deps.db, { userId, tokenHash: hash, expiresAt });
    return { resetUrl: `${config.WEB_URL.replace(/\/$/, "")}/reset-password/${token}`, expiresAt };
  }

  /** Emails the link. Never throws: true only when a real mailer accepted it. */
  async function sendEmail(user: UserRecord, resetUrl: string, expiresAt: Date, requestedBy?: Actor): Promise<boolean> {
    if (!deps.mailer) {
      deps.log.warn({ user_id: user.id }, "password reset email not sent: email is not configured");
      return false;
    }
    try {
      await deps.mailer.send(
        resetEmail({ to: user.email, name: user.name, company: config.COMPANY_NAME, url: resetUrl, expiresAt, requestedBy: requestedBy?.name }),
      );
      // The console adapter only prints the email (local dev).
      return deps.mailer.kind !== "console";
    } catch (err) {
      deps.log.warn({ user_id: user.id, err: String((err as Error).message) }, "password reset email failed");
      return false;
    }
  }

  /** A usable reset and its user, or a 404/410 that says why not. */
  async function resolve(token: string): Promise<{ reset: PasswordResetRecord; user: UserRecord }> {
    const reset = await passwordResetsRepo.findByTokenHash(deps.db, hashToken(token));
    const user = reset ? await usersRepo.findById(deps.db, reset.userId) : null;
    if (!reset || !user || user.status === "invited") throw new HttpError(404, "This reset link is not valid.", "reset_invalid");
    if (reset.usedAt) throw new HttpError(410, "This reset link was already used. Request a new one if you need to.", "reset_used");
    if (user.status === "disabled") throw new HttpError(410, "This account has been disabled.", "account_disabled");
    if (reset.expiresAt.getTime() <= Date.now()) throw new HttpError(410, "This reset link has expired. Request a new one.", "reset_expired");
    return { reset, user };
  }

  return {
    /** Admin-triggered reset for an active user: returns the link so it can be shared by hand. */
    async issue(user: UserRecord, actor: Actor): Promise<PasswordResetResultDto> {
      const { resetUrl, expiresAt } = await createLink(user.id);
      const emailSent = await sendEmail(user, resetUrl, expiresAt, actor);
      deps.log.info({ user_id: user.id, by: actor.id, email_sent: emailSent }, "password reset issued");
      return { resetUrl, emailSent };
    },

    /** Self-service. Behaves the same whether or not the account exists. */
    async forgot(body: ForgotPasswordBody): Promise<void> {
      const user = await usersRepo.findByEmail(deps.db, body.email);
      if (!user || user.status !== "active") return;
      const { resetUrl, expiresAt } = await createLink(user.id);
      // Not awaited: a slow mail server must not reveal that the account exists.
      void sendEmail(user, resetUrl, expiresAt);
      deps.log.info({ user_id: user.id }, "password reset requested");
    },

    async lookup(token: string): Promise<PasswordResetInfoDto> {
      const { reset, user } = await resolve(token);
      return { email: user.email, expiresAt: reset.expiresAt.toISOString() };
    },

    /** Sets the new password, signs the user out everywhere and signs them in here. */
    async reset(token: string, body: ResetPasswordBody): Promise<{ user: UserRecord; session: IssuedSession }> {
      const { reset, user } = await resolve(token);
      const passwordHash = await hashPassword(body.password);
      return withTransaction(deps.db, async (tx) => {
        // Two requests racing with the same link: only one wins.
        if (!(await passwordResetsRepo.markUsed(tx, reset.id))) {
          throw new HttpError(410, "This reset link was already used. Request a new one if you need to.", "reset_used");
        }
        const updated = await usersRepo.update(tx, user.id, { passwordHash });
        await sessionsRepo.deleteForUser(tx, user.id);
        const session = await sessions.issue(tx, user.id);
        deps.log.info({ user_id: user.id }, "password reset");
        return { user: updated!, session };
      });
    },
  };
}
