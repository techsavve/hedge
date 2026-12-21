import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { requireAuth, requireRole } from "../../../middleware/auth.ts";
import { rulesController } from "./controller.ts";

/** Mounted at /sop/rules. Everyone signed in can read the checklist; admins edit it. */
export function rulesRouter(deps: Deps): Router {
  const c = rulesController(deps);
  const router = Router();
  router.use(requireAuth(deps));
  router.get("/", c.list);
  router.post("/", requireRole("admin"), c.create);
  router.patch("/:id", requireRole("admin"), c.update);
  router.delete("/:id", requireRole("admin"), c.remove);
  return router;
}
