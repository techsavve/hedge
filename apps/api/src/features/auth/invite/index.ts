import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { inviteController } from "./controller.ts";

/** Mounted at /auth/invite. Public: the token in the path is the credential. */
export function inviteRouter(deps: Deps): Router {
  const c = inviteController(deps);
  const router = Router();
  router.get("/:token", c.lookup);
  router.post("/:token/accept", c.accept);
  return router;
}
