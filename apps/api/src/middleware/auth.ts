import { sessionsRepo, usersRepo, type UserRecord } from "@hedge/db";
import type { Role } from "@hedge/shared";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Deps } from "../deps.ts";
import { hashToken } from "../lib/crypto.ts";
import { HttpError } from "../lib/http.ts";

export const SESSION_COOKIE = "hedge_sid";

/** The signed-in user, set by `requireAuth`. */
export type Actor = UserRecord;

export function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** Loads the session from the cookie; 401 without a live session for an active user. */
export function requireAuth(deps: Deps): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) throw new HttpError(401, "sign in to continue");
    const userId = await sessionsRepo.findUserId(deps.db, hashToken(token));
    const user = userId ? await usersRepo.findById(deps.db, userId) : null;
    if (!user || user.status !== "active") throw new HttpError(401, "your session has ended, sign in again");
    res.locals.actor = user;
    next();
  };
}

export function requireRole(...roles: Role[]): RequestHandler {
  return (_req, res, next) => {
    if (!roles.includes(actorOf(res).role)) throw new HttpError(403, "you do not have access to this");
    next();
  };
}

export function actorOf(res: Response): Actor {
  const actor = res.locals.actor as Actor | undefined;
  if (!actor) throw new HttpError(401, "sign in to continue");
  return actor;
}
