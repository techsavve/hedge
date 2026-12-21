import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { requireAuth, requireRole } from "../../../middleware/auth.ts";
import { evaluationsController } from "./controller.ts";

/** Mounted at /sop/evaluations. Pilots read their own; admins read all and edit. */
export function evaluationsRouter(deps: Deps): Router {
  const c = evaluationsController(deps);
  const admin = requireRole("admin");
  const router = Router();
  router.use(requireAuth(deps));
  router.get("/", c.list);
  router.get("/report", c.report);
  router.get("/:id", c.get);
  router.post("/", admin, c.upsert);
  router.post("/bulk", admin, c.bulk);
  router.put("/:id", admin, c.update);
  router.delete("/:id", admin, c.remove);
  return router;
}
