import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { requireAuth, requireRole } from "../../../middleware/auth.ts";
import { mtAccountsController } from "./controller.ts";

/** Mounted at /trading/mt-accounts. Admins create and edit; pilots see their own. */
export function mtAccountsRouter(deps: Deps): Router {
  const c = mtAccountsController(deps);
  const admin = requireRole("admin");
  const router = Router();
  router.use(requireAuth(deps));
  router.get("/", c.list);
  router.get("/:id", c.get);
  router.post("/:id/credentials", c.credentials);
  router.post("/", admin, c.create);
  router.patch("/:id", admin, c.update);
  router.delete("/:id", admin, c.remove);
  return router;
}
