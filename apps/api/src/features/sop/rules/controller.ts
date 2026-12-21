import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { idParam } from "../../../lib/params.ts";
import { createRuleBody, updateRuleBody } from "./dto.ts";
import { rulesService } from "./service.ts";

export function rulesController(deps: Deps) {
  const service = rulesService(deps);
  return {
    async list(req: Request, res: Response) {
      ok(res, await service.list(req.query.active === "true"));
    },
    async create(req: Request, res: Response) {
      ok(res, await service.create(parse(createRuleBody, req.body)), 201);
    },
    async update(req: Request, res: Response) {
      ok(res, await service.update(parse(idParam, req.params).id, parse(updateRuleBody, req.body)));
    },
    async remove(req: Request, res: Response) {
      await service.remove(parse(idParam, req.params).id);
      ok(res, { deleted: true });
    },
  };
}
