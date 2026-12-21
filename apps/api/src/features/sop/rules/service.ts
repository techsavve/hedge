import { isUniqueViolation, sopRulesRepo } from "@hedge/db";
import type { SopRuleDto } from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { HttpError } from "../../../lib/http.ts";
import { ruleKeyFromLabel, toRuleDto, type CreateRuleBody, type UpdateRuleBody } from "./dto.ts";

export function rulesService(deps: Deps) {
  return {
    async list(activeOnly: boolean): Promise<SopRuleDto[]> {
      return (await sopRulesRepo.list(deps.db, { activeOnly })).map(toRuleDto);
    },

    async create(body: CreateRuleBody): Promise<SopRuleDto> {
      try {
        const rule = await sopRulesRepo.create(deps.db, {
          key: body.key ?? ruleKeyFromLabel(body.label),
          label: body.label,
          description: body.description ?? null,
          sortOrder: body.sortOrder,
        });
        return toRuleDto(rule);
      } catch (err) {
        if (isUniqueViolation(err)) throw new HttpError(409, "a rule with this key already exists — pick another key");
        throw err;
      }
    },

    async update(id: string, body: UpdateRuleBody): Promise<SopRuleDto> {
      const rule = await sopRulesRepo.update(deps.db, id, body);
      if (!rule) throw new HttpError(404, "rule not found");
      return toRuleDto(rule);
    },

    /** Past evaluations keep their own copy of the rule, so deleting is safe. */
    async remove(id: string): Promise<void> {
      if (!(await sopRulesRepo.delete(deps.db, id))) throw new HttpError(404, "rule not found");
    },
  };
}
