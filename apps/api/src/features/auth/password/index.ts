import { Router } from "express";
import type { Deps } from "../../../deps.ts";
import { passwordController } from "./controller.ts";

/** Mounted at /auth/password. Public: the token in the path is the credential. */
export function passwordRouter(deps: Deps): Router {
  const c = passwordController(deps);
  const router = Router();
  router.post("/forgot", c.forgot);
  router.get("/reset/:token", c.lookup);
  router.post("/reset/:token", c.reset);
  return router;
}
