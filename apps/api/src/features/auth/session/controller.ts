import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { actorOf, readCookie, SESSION_COOKIE } from "../../../middleware/auth.ts";
import { toUserDto } from "../../admin/users/dto.ts";
import { loginBody } from "./dto.ts";
import { sessionService, type IssuedSession } from "./service.ts";

export function setSessionCookie(deps: Deps, res: Response, session: IssuedSession): void {
  res.cookie(SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: deps.config.cookieSecure,
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
}

export function sessionController(deps: Deps) {
  const service = sessionService(deps);
  return {
    async login(req: Request, res: Response) {
      const { session, user } = await service.login(parse(loginBody, req.body));
      setSessionCookie(deps, res, session);
      ok(res, toUserDto(user));
    },

    async me(_req: Request, res: Response) {
      ok(res, toUserDto(actorOf(res)));
    },

    async logout(req: Request, res: Response) {
      await service.logout(readCookie(req, SESSION_COOKIE));
      res.clearCookie(SESSION_COOKIE, { path: "/" });
      ok(res, { signedOut: true });
    },
  };
}
