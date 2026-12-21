import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { requireAuth, requireRole } from "../../../middleware/auth.ts";
import { usersController } from "./controller.ts";

/** Mounted at /admin/users. Admins only. */
export function usersRouter(deps: Deps): Router {
  const c = usersController(deps);
  const router = Router();
  router.use(requireAuth(deps), requireRole("admin"));
  router.get("/", c.list);
  router.post("/", c.invite);
  router.get("/:id", c.get);
  router.patch("/:id", c.update);
  router.delete("/:id", c.remove);
  router.post("/:id/invite", c.resendInvite);
  router.post("/:id/password-reset", c.passwordReset);
  return router;
}
