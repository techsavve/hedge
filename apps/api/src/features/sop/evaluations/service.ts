import { evaluationsRepo, sopRulesRepo, usersRepo, withTransaction, type CheckValue, type Queryable } from "@hedge/db";
import {
  complianceScore,
  dailyCompliance,
  evaluationStatus,
  previousPeriod,
  ruleBreaches,
  summarize,
  type EvaluationDto,
  type EvaluationReportDto,
  type PilotSummaryDto,
} from "@hedge/shared";
import type { Deps } from "../../../deps.ts";
import { HttpError } from "../../../lib/http.ts";
import type { Actor } from "../../../middleware/auth.ts";
import { toEvaluationDto, type BulkBody, type EvaluationBody, type ListQuery, type UpdateEvaluationBody } from "./dto.ts";

export function evaluationsService(deps: Deps) {
  /** Pilots only ever see their own sessions, whatever they ask for. */
  const scope = (q: ListQuery, actor: Actor): ListQuery => (actor.role === "admin" ? q : { ...q, userId: actor.id });

  /**
   * Turns `{key, passed}` input into the stored snapshot `{key, label, passed}`.
   * Labels come from the current rules, then from the snapshot being edited.
   */
  async function snapshot(db: Queryable, input: { key: string; passed: boolean }[], previous: CheckValue[] = []): Promise<CheckValue[]> {
    const labels = new Map(previous.map((c) => [c.key, c.label]));
    for (const r of await sopRulesRepo.list(db)) labels.set(r.key, r.label);
    const seen = new Set<string>();
    return input.map((c) => {
      const label = labels.get(c.key);
      if (!label) throw new HttpError(400, `unknown SOP rule "${c.key}"`);
      if (seen.has(c.key)) throw new HttpError(400, `rule "${c.key}" appears twice`);
      seen.add(c.key);
      return { key: c.key, label, passed: c.passed };
    });
  }

  async function mustBePilot(db: Queryable, userId: string): Promise<void> {
    const user = await usersRepo.findById(db, userId);
    if (!user) throw new HttpError(404, "pilot not found");
    if (user.role !== "pilot") throw new HttpError(400, "evaluations can only be logged for pilots");
  }

  async function save(db: Queryable, body: EvaluationBody, actor: Actor): Promise<string> {
    await mustBePilot(db, body.userId);
    const checks = await snapshot(db, body.checks);
    const score = complianceScore(checks);
    return evaluationsRepo.upsert(db, {
      userId: body.userId,
      sessionDate: body.sessionDate,
      checks,
      outcome: body.outcome,
      score,
      status: evaluationStatus(body.outcome, score),
      notes: body.notes ?? null,
      createdBy: actor.id,
    });
  }

  async function mustFind(id: string, actor: Actor) {
    const e = await evaluationsRepo.findById(deps.db, id);
    // 404 (not 403) for someone else's session: do not reveal that it exists.
    if (!e || (actor.role !== "admin" && e.userId !== actor.id)) throw new HttpError(404, "evaluation not found");
    return e;
  }

  return {
    async list(q: ListQuery, actor: Actor): Promise<EvaluationDto[]> {
      return (await evaluationsRepo.list(deps.db, scope(q, actor))).map(toEvaluationDto);
    },

    async get(id: string, actor: Actor): Promise<EvaluationDto> {
      return toEvaluationDto(await mustFind(id, actor));
    },

    async report(q: ListQuery, actor: Actor): Promise<EvaluationReportDto> {
      const scoped = scope(q, actor);
      const rows = await evaluationsRepo.list(deps.db, scoped);
      const byPilot = new Map<string, typeof rows>();
      for (const r of rows) byPilot.set(r.userId, [...(byPilot.get(r.userId) ?? []), r]);
      const pilots: PilotSummaryDto[] = [...byPilot.values()]
        .map((list) => ({
          ...summarize(list),
          userId: list[0]!.userId,
          pilotName: list[0]!.pilotName,
          accountCode: list[0]!.accountCode,
          // Days the pilot traded (not news-only), oldest first.
          trend: dailyCompliance(list)
            .filter((d) => d.pending < d.sessions)
            .map((d) => d.compliance),
        }))
        .sort((a, b) => (a.accountCode ?? a.pilotName).localeCompare(b.accountCode ?? b.pilotName));
      // The equally long period before, same pilots and filters (pilots still only see themselves).
      const previous =
        scoped.from && scoped.to
          ? summarize(await evaluationsRepo.list(deps.db, { ...scoped, ...previousPeriod(scoped.from, scoped.to) }))
          : null;
      return { summary: summarize(rows), previous, pilots, rules: ruleBreaches(rows), daily: dailyCompliance(rows) };
    },

    /** Creates the session, or replaces the one the pilot already has that day. */
    async upsert(body: EvaluationBody, actor: Actor): Promise<EvaluationDto> {
      const id = await save(deps.db, body, actor);
      return toEvaluationDto((await evaluationsRepo.findById(deps.db, id))!);
    },

    async bulk(body: BulkBody, actor: Actor): Promise<EvaluationDto[]> {
      const ids = await withTransaction(deps.db, async (tx) => {
        const out: string[] = [];
        for (const entry of body.entries) out.push(await save(tx, { ...entry, sessionDate: body.sessionDate }, actor));
        return out;
      });
      deps.log.info({ by: actor.id, date: body.sessionDate, count: ids.length }, "day sheet saved");
      return (await evaluationsRepo.list(deps.db, { from: body.sessionDate, to: body.sessionDate }))
        .filter((e) => ids.includes(e.id))
        .map(toEvaluationDto);
    },

    async update(id: string, body: UpdateEvaluationBody, actor: Actor): Promise<EvaluationDto> {
      const existing = await mustFind(id, actor);
      const checks = await snapshot(deps.db, body.checks, existing.checks);
      const score = complianceScore(checks);
      try {
        await evaluationsRepo.update(deps.db, id, {
          sessionDate: body.sessionDate,
          checks,
          outcome: body.outcome,
          score,
          status: evaluationStatus(body.outcome, score),
          notes: body.notes ?? null,
        });
      } catch (err) {
        if ((err as { code?: string }).code === "23505") throw new HttpError(409, "this pilot already has a session on that date");
        throw err;
      }
      return toEvaluationDto((await evaluationsRepo.findById(deps.db, id))!);
    },

    async remove(id: string, actor: Actor): Promise<void> {
      await mustFind(id, actor);
      await evaluationsRepo.delete(deps.db, id);
    },
  };
}
