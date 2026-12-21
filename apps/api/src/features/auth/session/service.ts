import { sessionsRepo, usersRepo, type Queryable, type UserRecord } from "@hedge/db";
import type { Deps } from "../../../deps.ts";
import { hashToken, newToken, verifyPassword } from "../../../lib/crypto.ts";
import { HttpError } from "../../../lib/http.ts";
import type { LoginBody } from "./dto.ts";

export interface IssuedSession {
  token: string;
  expiresAt: Date;
}

export function sessionService(deps: Deps) {
  const ttlMs = deps.config.SESSION_TTL_DAYS * 86_400_000;

  async function issue(db: Queryable, userId: string): Promise<IssuedSession> {
    const { token, hash } = newToken();
    const expiresAt = new Date(Date.now() + ttlMs);
    await sessionsRepo.create(db, { tokenHash: hash, userId, expiresAt });
    await usersRepo.touchLogin(db, userId);
    return { token, expiresAt };
  }

  return {
    issue,

    async login(body: LoginBody): Promise<{ session: IssuedSession; user: UserRecord }> {
      const user = await usersRepo.findByEmail(deps.db, body.email);
      const valid = await verifyPassword(body.password, user?.passwordHash ?? null);
      // One message for every failure, so the form does not reveal which emails exist.
      if (!user || !valid || user.status !== "active") throw new HttpError(401, "email or password is incorrect", "invalid_credentials");
      const session = await issue(deps.db, user.id);
      deps.log.info({ user_id: user.id }, "signed in");
      return { session, user: (await usersRepo.findById(deps.db, user.id))! };
    },

    async logout(token: string | null): Promise<void> {
      if (token) await sessionsRepo.delete(deps.db, hashToken(token));
    },
  };
}
