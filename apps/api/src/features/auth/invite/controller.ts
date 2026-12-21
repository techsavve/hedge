import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { toUserDto } from "../../admin/users/dto.ts";
import { setSessionCookie } from "../session/controller.ts";
import { acceptInviteBody, tokenParam } from "./dto.ts";
import { inviteService } from "./service.ts";

export function inviteController(deps: Deps) {
  const service = inviteService(deps);
  return {
    async lookup(req: Request, res: Response) {
      const { token } = parse(tokenParam, req.params);
      ok(res, await service.lookup(token));
    },

    async accept(req: Request, res: Response) {
      const { token } = parse(tokenParam, req.params);
      const { user, session } = await service.accept(token, parse(acceptInviteBody, req.body));
      setSessionCookie(deps, res, session);
      ok(res, toUserDto(user));
    },
  };
}
