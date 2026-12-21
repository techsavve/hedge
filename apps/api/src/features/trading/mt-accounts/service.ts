import { isUniqueViolation, mtAccountsRepo, usersRepo, withTransaction, type MtAccountInput, type MtAccountRecord } from "@hedge/db";
import type { MtAccountDto, MtCredentialsDto } from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { decrypt, encrypt } from "../../../lib/crypto.ts";
import { HttpError } from "../../../lib/http.ts";
import type { Actor } from "../../../middleware/auth.ts";
import { toAccountDto, type CreateAccountBody, type UpdateAccountBody } from "./dto.ts";

export function mtAccountsService(deps: Deps) {
  const key = deps.config.ENCRYPTION_KEY;

  async function mustFind(id: string, actor: Actor): Promise<MtAccountRecord> {
    const a = await mtAccountsRepo.findById(deps.db, id);
    if (!a || (actor.role !== "admin" && a.userId !== actor.id)) throw new HttpError(404, "account not found");
    return a;
  }

  async function mustBePilot(userId: string): Promise<void> {
    const user = await usersRepo.findById(deps.db, userId);
    if (!user) throw new HttpError(404, "pilot not found");
    if (user.role !== "pilot") throw new HttpError(400, "MetaTrader accounts can only be assigned to pilots");
  }

  const conflict = (err: unknown): never => {
    if (isUniqueViolation(err)) throw new HttpError(409, "this login is already registered on that server");
    throw err;
  };

  return {
    async list(userId: string | undefined, actor: Actor): Promise<MtAccountDto[]> {
      const scoped = actor.role === "admin" ? userId : actor.id;
      return (await mtAccountsRepo.list(deps.db, { userId: scoped })).map((a) => toAccountDto(a));
    },

    async get(id: string, actor: Actor): Promise<MtAccountDto> {
      const a = await mustFind(id, actor);
      return toAccountDto(a, await mtAccountsRepo.snapshots(deps.db, id));
    },

    async create(body: CreateAccountBody, actor: Actor): Promise<MtAccountDto> {
      await mustBePilot(body.userId);
      const { password, ...rest } = body;
      const input: MtAccountInput = {
        ...rest,
        balance: body.balance ?? body.startingBalance,
        equity: body.equity ?? body.balance ?? body.startingBalance,
        passwordEnc: password ? encrypt(password, key) : null,
        terminalUrl: body.terminalUrl ?? null,
        notes: body.notes ?? null,
      };
      const id = await withTransaction(deps.db, async (tx) => {
        const id = await mtAccountsRepo.create(tx, input);
        await mtAccountsRepo.addSnapshot(tx, id, input.balance, input.equity);
        return id;
      }).catch(conflict);
      deps.log.info({ account_id: id, user_id: body.userId, by: actor.id }, "mt account created");
      return this.get(id, actor);
    },

    async update(id: string, body: UpdateAccountBody, actor: Actor): Promise<MtAccountDto> {
      const current = await mustFind(id, actor);
      if (body.userId) await mustBePilot(body.userId);
      const { password, ...rest } = body;
      const patch: Partial<MtAccountInput> = { ...rest };
      if (password !== undefined) patch.passwordEnc = password ? encrypt(password, key) : null;
      const balance = body.balance ?? current.balance;
      const equity = body.equity ?? current.equity;
      const moved = balance !== current.balance || equity !== current.equity;
      await withTransaction(deps.db, async (tx) => {
        await mtAccountsRepo.update(tx, id, patch);
        if (moved) await mtAccountsRepo.addSnapshot(tx, id, balance, equity);
      }).catch(conflict);
      return this.get(id, actor);
    },

    async remove(id: string, actor: Actor): Promise<void> {
      await mustFind(id, actor);
      await mtAccountsRepo.delete(deps.db, id);
      deps.log.info({ account_id: id, by: actor.id }, "mt account deleted");
    },

    /** Decrypts the stored password for the account's pilot or an admin, on explicit request. */
    async credentials(id: string, actor: Actor): Promise<MtCredentialsDto> {
      const a = await mustFind(id, actor);
      deps.log.info({ account_id: id, by: actor.id }, "mt credentials revealed");
      return { login: a.login, server: a.server, password: a.passwordEnc ? decrypt(a.passwordEnc, key) : null };
    },
  };
}
