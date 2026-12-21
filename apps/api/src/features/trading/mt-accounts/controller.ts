import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { idParam } from "../../../lib/params.ts";
import { actorOf } from "../../../middleware/auth.ts";
import { createAccountBody, listAccountsQuery, updateAccountBody } from "./dto.ts";
import { mtAccountsService } from "./service.ts";

export function mtAccountsController(deps: Deps) {
  const service = mtAccountsService(deps);
  return {
    async list(req: Request, res: Response) {
      ok(res, await service.list(parse(listAccountsQuery, req.query).userId, actorOf(res)));
    },
    async get(req: Request, res: Response) {
      ok(res, await service.get(parse(idParam, req.params).id, actorOf(res)));
    },
    async create(req: Request, res: Response) {
      ok(res, await service.create(parse(createAccountBody, req.body), actorOf(res)), 201);
    },
    async update(req: Request, res: Response) {
      ok(res, await service.update(parse(idParam, req.params).id, parse(updateAccountBody, req.body), actorOf(res)));
    },
    async remove(req: Request, res: Response) {
      await service.remove(parse(idParam, req.params).id, actorOf(res));
      ok(res, { deleted: true });
    },
    async credentials(req: Request, res: Response) {
      res.setHeader("Cache-Control", "no-store");
      ok(res, await service.credentials(parse(idParam, req.params).id, actorOf(res)));
    },
  };
}
