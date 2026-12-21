import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { toUserDto } from "../../admin/users/dto.ts";
import { setSessionCookie } from "../session/controller.ts";
import { forgotPasswordBody, resetPasswordBody, tokenParam } from "./dto.ts";
import { passwordService } from "./service.ts";

export function passwordController(deps: Deps) {
  const service = passwordService(deps);
  return {
    async forgot(req: Request, res: Response) {
      await service.forgot(parse(forgotPasswordBody, req.body));
      // Same answer whether or not the account exists.
      ok(res, { ok: true });
    },

    async lookup(req: Request, res: Response) {
      const { token } = parse(tokenParam, req.params);
      ok(res, await service.lookup(token));
    },

    async reset(req: Request, res: Response) {
      const { token } = parse(tokenParam, req.params);
      const { user, session } = await service.reset(token, parse(resetPasswordBody, req.body));
      setSessionCookie(deps, res, session);
      ok(res, toUserDto(user));
    },
  };
}
