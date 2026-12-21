import type { Queryable } from "../client.ts";

export interface MtAccountRecord {
  id: string;
  userId: string;
  pilotName: string;
  label: string;
  platform: "MT4" | "MT5";
  broker: string;
  server: string;
  login: string;
  passwordEnc: string | null;
  phase: "evaluation" | "verification" | "funded";
  status: "active" | "passed" | "failed" | "paused";
  currency: string;
  startingBalance: number;
  balance: number;
  equity: number;
  profitTargetPct: number;
  maxDrawdownPct: number;
  dailyDrawdownPct: number;
  terminalUrl: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MtSnapshotRecord {
  balance: number;
  equity: number;
  recordedAt: Date;
}

export type MtAccountInput = Omit<MtAccountRecord, "id" | "pilotName" | "createdAt" | "updatedAt">;

const SELECT = `SELECT a.id, a.user_id AS "userId", u.name AS "pilotName", a.label, a.platform, a.broker, a.server, a.login,
  a.password_enc AS "passwordEnc", a.phase, a.status, a.currency, a.starting_balance AS "startingBalance", a.balance, a.equity,
  a.profit_target_pct AS "profitTargetPct", a.max_drawdown_pct AS "maxDrawdownPct", a.daily_drawdown_pct AS "dailyDrawdownPct",
  a.terminal_url AS "terminalUrl", a.notes, a.created_at AS "createdAt", a.updated_at AS "updatedAt"
  FROM mt_accounts a JOIN users u ON u.id = a.user_id`;

const COLS: [keyof MtAccountInput, string][] = [
  ["userId", "user_id"],
  ["label", "label"],
  ["platform", "platform"],
  ["broker", "broker"],
  ["server", "server"],
  ["login", "login"],
  ["passwordEnc", "password_enc"],
  ["phase", "phase"],
  ["status", "status"],
  ["currency", "currency"],
  ["startingBalance", "starting_balance"],
  ["balance", "balance"],
  ["equity", "equity"],
  ["profitTargetPct", "profit_target_pct"],
  ["maxDrawdownPct", "max_drawdown_pct"],
  ["dailyDrawdownPct", "daily_drawdown_pct"],
  ["terminalUrl", "terminal_url"],
  ["notes", "notes"],
];

export const mtAccountsRepo = {
  async list(db: Queryable, filter: { userId?: string } = {}): Promise<MtAccountRecord[]> {
    const { rows } = await db.query<MtAccountRecord>(
      `${SELECT} WHERE ($1::uuid IS NULL OR a.user_id = $1) ORDER BY u.name, a.created_at`,
      [filter.userId ?? null],
    );
    return rows;
  },

  async findById(db: Queryable, id: string): Promise<MtAccountRecord | null> {
    const { rows } = await db.query<MtAccountRecord>(`${SELECT} WHERE a.id = $1`, [id]);
    return rows[0] ?? null;
  },

  async create(db: Queryable, input: MtAccountInput): Promise<string> {
    const values = COLS.map(([k]) => input[k]);
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO mt_accounts (${COLS.map(([, c]) => c).join(", ")})
       VALUES (${COLS.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
      values,
    );
    return rows[0]!.id;
  },

  async update(db: Queryable, id: string, patch: Partial<MtAccountInput>): Promise<boolean> {
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [k, col] of COLS) {
      if (k in patch) {
        values.push(patch[k]);
        sets.push(`${col} = $${values.length}`);
      }
    }
    if (!sets.length) return true;
    values.push(id);
    const { rowCount } = await db.query(
      `UPDATE mt_accounts SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length}`,
      values,
    );
    return (rowCount ?? 0) > 0;
  },

  async delete(db: Queryable, id: string): Promise<boolean> {
    const { rowCount } = await db.query("DELETE FROM mt_accounts WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  },

  async addSnapshot(db: Queryable, accountId: string, balance: number, equity: number, recordedAt?: Date): Promise<void> {
    await db.query("INSERT INTO mt_account_snapshots (account_id, balance, equity, recorded_at) VALUES ($1, $2, $3, COALESCE($4, now()))", [
      accountId,
      balance,
      equity,
      recordedAt ?? null,
    ]);
  },

  async snapshots(db: Queryable, accountId: string, limit = 200): Promise<MtSnapshotRecord[]> {
    const { rows } = await db.query<MtSnapshotRecord>(
      `SELECT balance, equity, recorded_at AS "recordedAt" FROM (
         SELECT * FROM mt_account_snapshots WHERE account_id = $1 ORDER BY recorded_at DESC LIMIT $2
       ) s ORDER BY recorded_at`,
      [accountId, limit],
    );
    return rows;
  },
};
