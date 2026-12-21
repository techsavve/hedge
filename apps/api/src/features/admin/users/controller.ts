import type { Request, Response } from "express";
import { z } from "zod";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { actorOf } from "../../../middleware/auth.ts";
import { inviteUserBody, listUsersQuery, updateUserBody } from "./dto.ts";
import { usersService } from "./service.ts";

export const idParam = z.object({ id: z.string().uuid("invalid id") });

export function usersController(deps: Deps) {
  const service = usersService(deps);
  return {
    async list(req: Request, res: Response) {
      ok(res, await service.list(parse(listUsersQuery, req.query).role));
    },
    async get(req: Request, res: Response) {
      ok(res, await service.get(parse(idParam, req.params).id));
    },
    async invite(req: Request, res: Response) {
      ok(res, await service.invite(parse(inviteUserBody, req.body), actorOf(res)), 201);
    },
    async resendInvite(req: Request, res: Response) {
      ok(res, await service.resendInvite(parse(idParam, req.params).id, actorOf(res)));
    },
    async passwordReset(req: Request, res: Response) {
      ok(res, await service.passwordReset(parse(idParam, req.params).id, actorOf(res)));
    },
    async update(req: Request, res: Response) {
      ok(res, await service.update(parse(idParam, req.params).id, parse(updateUserBody, req.body), actorOf(res)));
    },
    async remove(req: Request, res: Response) {
      await service.remove(parse(idParam, req.params).id, actorOf(res));
      ok(res, { deleted: true });
    },
  };
}
