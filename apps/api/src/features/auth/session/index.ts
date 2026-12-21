import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { requireAuth } from "../../../middleware/auth.ts";
import { sessionController } from "./controller.ts";

/** Mounted at /auth/session. */
export function sessionRouter(deps: Deps): Router {
  const c = sessionController(deps);
  const router = Router();
  router.post("/", c.login);
  router.get("/", requireAuth(deps), c.me);
  router.delete("/", c.logout);
  return router;
}
