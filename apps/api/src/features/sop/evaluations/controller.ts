import type { Request, Response } from "express";
import type { Deps } from "../../../deps.ts";
import { ok, parse } from "../../../lib/http.ts";
import { idParam } from "../../../lib/params.ts";
import { actorOf } from "../../../middleware/auth.ts";
import { bulkBody, evaluationBody, listQuery, updateEvaluationBody } from "./dto.ts";
import { evaluationsService } from "./service.ts";

export function evaluationsController(deps: Deps) {
  const service = evaluationsService(deps);
  return {
    async list(req: Request, res: Response) {
      ok(res, await service.list(parse(listQuery, req.query), actorOf(res)));
    },
    async report(req: Request, res: Response) {
      ok(res, await service.report(parse(listQuery, req.query), actorOf(res)));
    },
    async get(req: Request, res: Response) {
      ok(res, await service.get(parse(idParam, req.params).id, actorOf(res)));
    },
    async upsert(req: Request, res: Response) {
      ok(res, await service.upsert(parse(evaluationBody, req.body), actorOf(res)), 201);
    },
    async bulk(req: Request, res: Response) {
      ok(res, await service.bulk(parse(bulkBody, req.body), actorOf(res)), 201);
    },
    async update(req: Request, res: Response) {
      ok(res, await service.update(parse(idParam, req.params).id, parse(updateEvaluationBody, req.body), actorOf(res)));
    },
    async remove(req: Request, res: Response) {
      await service.remove(parse(idParam, req.params).id, actorOf(res));
      ok(res, { deleted: true });
    },
  };
}
