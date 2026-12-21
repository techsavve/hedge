import type { Queryable } from "../client.ts";

export type UserRole = "admin" | "pilot";
export type UserStatus = "invited" | "active" | "disabled";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string | null;
  accountCode: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const COLUMNS = `id, email, name, role, status, password_hash AS "passwordHash", account_code AS "accountCode",
  last_login_at AS "lastLoginAt", created_at AS "createdAt", updated_at AS "updatedAt"`;

export const usersRepo = {
  async findById(db: Queryable, id: string): Promise<UserRecord | null> {
    const { rows } = await db.query<UserRecord>(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findByEmail(db: Queryable, email: string): Promise<UserRecord | null> {
    const { rows } = await db.query<UserRecord>(`SELECT ${COLUMNS} FROM users WHERE lower(email) = lower($1)`, [email]);
    return rows[0] ?? null;
  },

  async list(db: Queryable, filter: { role?: UserRole } = {}): Promise<UserRecord[]> {
    const { rows } = await db.query<UserRecord>(
      `SELECT ${COLUMNS} FROM users WHERE ($1::text IS NULL OR role = $1)
       ORDER BY role, account_code NULLS LAST, name`,
      [filter.role ?? null],
    );
    return rows;
  },

  async create(
    db: Queryable,
    input: { email: string; name: string; role: UserRole; accountCode: string | null; status?: UserStatus; passwordHash?: string | null },
  ): Promise<UserRecord> {
    const { rows } = await db.query<UserRecord>(
      `INSERT INTO users (email, name, role, account_code, status, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNS}`,
      [input.email, input.name, input.role, input.accountCode, input.status ?? "invited", input.passwordHash ?? null],
    );
    return rows[0]!;
  },

  async update(
    db: Queryable,
    id: string,
    patch: Partial<Pick<UserRecord, "name" | "role" | "status" | "accountCode" | "passwordHash">>,
  ): Promise<UserRecord | null> {
    const map: Record<string, string> = {
      name: "name",
      role: "role",
      status: "status",
      accountCode: "account_code",
      passwordHash: "password_hash",
    };
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [k, col] of Object.entries(map)) {
      if (k in patch) {
        values.push((patch as Record<string, unknown>)[k]);
        sets.push(`${col} = $${values.length}`);
      }
    }
    if (!sets.length) return this.findById(db, id);
    values.push(id);
    const { rows } = await db.query<UserRecord>(
      `UPDATE users SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length} RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0] ?? null;
  },

  async touchLogin(db: Queryable, id: string): Promise<void> {
    await db.query("UPDATE users SET last_login_at = now() WHERE id = $1", [id]);
  },

  async delete(db: Queryable, id: string): Promise<boolean> {
    const { rowCount } = await db.query("DELETE FROM users WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  },

  /** Highest numeric suffix among account codes with this prefix (CIS-P07 → 7). */
  async maxAccountNumber(db: Queryable, prefix: string): Promise<number> {
    const { rows } = await db.query<{ n: number | null }>(
      `SELECT max(substring(account_code FROM length($1) + 1)::int) AS n FROM users
       WHERE account_code LIKE $1 || '%' AND substring(account_code FROM length($1) + 1) ~ '^[0-9]+$'`,
      [prefix],
    );
    return rows[0]?.n ?? 0;
  },

  async countAdmins(db: Queryable): Promise<number> {
    const { rows } = await db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND status = 'active'",
    );
    return rows[0]?.n ?? 0;
  },
};
