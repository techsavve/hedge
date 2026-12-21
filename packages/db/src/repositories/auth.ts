import type { Queryable } from "../client.ts";

export interface InviteRecord {
  id: string;
  userId: string;
  expiresAt: Date;
  acceptedAt: Date | null;
}

export const invitesRepo = {
  async create(db: Queryable, input: { userId: string; tokenHash: string; createdBy: string | null; expiresAt: Date }): Promise<void> {
    // A new invite replaces any earlier unaccepted one.
    await db.query("DELETE FROM invites WHERE user_id = $1 AND accepted_at IS NULL", [input.userId]);
    await db.query("INSERT INTO invites (user_id, token_hash, created_by, expires_at) VALUES ($1, $2, $3, $4)", [
      input.userId,
      input.tokenHash,
      input.createdBy,
      input.expiresAt,
    ]);
  },

  async findByTokenHash(db: Queryable, tokenHash: string): Promise<InviteRecord | null> {
    const { rows } = await db.query<InviteRecord>(
      `SELECT id, user_id AS "userId", expires_at AS "expiresAt", accepted_at AS "acceptedAt"
       FROM invites WHERE token_hash = $1`,
      [tokenHash],
    );
    return rows[0] ?? null;
  },

  async markAccepted(db: Queryable, id: string): Promise<void> {
    await db.query("UPDATE invites SET accepted_at = now() WHERE id = $1", [id]);
  },
};

export interface PasswordResetRecord {
  id: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export const passwordResetsRepo = {
  async create(db: Queryable, input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void> {
    // A new reset link replaces any earlier unused one.
    await db.query("DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL", [input.userId]);
    await db.query("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)", [
      input.userId,
      input.tokenHash,
      input.expiresAt,
    ]);
  },

  async findByTokenHash(db: Queryable, tokenHash: string): Promise<PasswordResetRecord | null> {
    const { rows } = await db.query<PasswordResetRecord>(
      `SELECT id, user_id AS "userId", expires_at AS "expiresAt", used_at AS "usedAt"
       FROM password_resets WHERE token_hash = $1`,
      [tokenHash],
    );
    return rows[0] ?? null;
  },

  /** Marks the reset used; false when it already was (a concurrent request won). */
  async markUsed(db: Queryable, id: string): Promise<boolean> {
    const { rowCount } = await db.query("UPDATE password_resets SET used_at = now() WHERE id = $1 AND used_at IS NULL", [id]);
    return (rowCount ?? 0) > 0;
  },
};

export const sessionsRepo = {
  async create(db: Queryable, input: { tokenHash: string; userId: string; expiresAt: Date }): Promise<void> {
    await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
      input.tokenHash,
      input.userId,
      input.expiresAt,
    ]);
  },

  /** The user id of a live session, or null when it is missing or expired. */
  async findUserId(db: Queryable, tokenHash: string): Promise<string | null> {
    const { rows } = await db.query<{ userId: string }>(
      `SELECT user_id AS "userId" FROM sessions WHERE token_hash = $1 AND expires_at > now()`,
      [tokenHash],
    );
    return rows[0]?.userId ?? null;
  },

  async delete(db: Queryable, tokenHash: string): Promise<void> {
    await db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  },

  async deleteForUser(db: Queryable, userId: string): Promise<void> {
    await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
  },

  async deleteExpired(db: Queryable): Promise<number> {
    const { rowCount } = await db.query("DELETE FROM sessions WHERE expires_at <= now()");
    return rowCount ?? 0;
  },
};
