import { NOT_SURE, type DraftAnswers } from "@/lib/questionnaire/schema";
import { rangeFor } from "./costs";
import type { EngineData, GrantResult, PlanStep } from "./types";

/**
 * The plan, in building-physics order.
 *
 * Order comes from config/plan.json, not from what the household ticked, and
 * not from the order the grants appear in. Selecting nothing is a valid state:
 * the always-include steps still come back.
 */
export function buildPlan(
  data: EngineData,
  results: readonly GrantResult[],
  answers: DraftAnswers,
): PlanStep[] {
  const selected = new Set(data.plan.alwaysInclude);
  const works = answers.intendedWorks ?? [];

  if (works.includes(NOT_SURE)) {
    // "Not sure yet" means start from the fabric and work outwards, which is
    // every step, in order.
    for (const ids of Object.values(data.plan.works)) {
      for (const id of ids) selected.add(id);
    }
  } else {
    for (const work of works) {
      for (const id of data.plan.works[work] ?? []) selected.add(id);
    }
  }

  const verdicts = new Map(results.map((item) => [item.grantId, item.verdict]));
  const grants = new Map(data.grants.map((grant) => [grant.id, grant]));
  const costs = new Map(data.costs.map((cost) => [cost.id, cost]));

  return data.plan.steps
    .filter((step) => selected.has(step.grantId))
    .filter((step) => verdicts.get(step.grantId) !== "not_eligible")
    .sort((a, b) => a.order - b.order)
    .map((step) => {
      const grant = grants.get(step.grantId);
      const cost = costs.get(step.grantId);

      return {
        grantId: step.grantId,
        name: grant?.name ?? step.grantId,
        description: grant?.description ?? "",
        kind: grant?.kind ?? "grant",
        order: step.order,
        verdict: verdicts.get(step.grantId) ?? "unclear",
        cost: rangeFor(cost, answers.homeType),
        costSource: cost?.sourceUrl ?? null,
        costChecked: cost?.lastVerified ?? null,
      };
    });
}
