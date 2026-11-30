import type { PlanStepConfig } from "@/lib/config";
import { NOT_SURE, type DraftAnswers } from "@/lib/questionnaire/schema";
import { berFor } from "./ber";
import { costFor } from "./costs";
import type { EngineData, GrantResult, PlanStep } from "./types";

/** A missing or unsure answer cannot rule a condition out. */
function answerFits(
  answer: string | readonly string[] | undefined,
  allowed: readonly string[],
): boolean {
  if (answer === undefined) return true;

  const values = Array.isArray(answer) ? answer : [answer];
  if (values.length === 0 || values.includes(NOT_SURE)) return true;

  return values.some((value) => allowed.includes(value));
}

/**
 * Does this step's routing or sequencing condition fit the answers?
 *
 * Wall-type routing comes from config so a cavity house does not see both wall
 * routes. eligibility.json still owns the verdict, and check:config keeps the
 * route values in step with its `wallTypeIn` rules. Heating-fuel fit stays out
 * of the plan: eligibility owns that fact. Only a definite answer can rule a
 * step out; "not sure" leaves it in place.
 */
function whenMatches(
  when: PlanStepConfig["when"],
  answers: DraftAnswers,
): boolean {
  if (!when) return true;

  // Every condition names the answer it is checked against. Iterate the
  // condition so a new field cannot be added to the schema and then ignored.
  return (Object.keys(when) as (keyof typeof when)[]).every((field) => {
    const allowed = when[field];
    return !allowed || answerFits(answers[field], allowed);
  });
}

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
  const works = answers.intendedWorks ?? [];
  // "Not sure yet" means start from the fabric and work outwards, which is
  // every step, in order.
  const selected = new Set([
    ...data.plan.alwaysInclude,
    ...(works.includes(NOT_SURE)
      ? Object.values(data.plan.works).flat()
      : works.flatMap((work) => data.plan.works[work] ?? [])),
  ]);
  const verdicts = new Map(results.map((item) => [item.grantId, item.verdict]));
  const grants = new Map(data.grants.map((grant) => [grant.id, grant]));
  const costs = new Map(data.costs.map((cost) => [cost.id, cost]));
  const ber = new Map(data.berImpact.map((entry) => [entry.id, entry]));

  return data.plan.steps
    .filter((step) => selected.has(step.grantId))
    .filter((step) => whenMatches(step.when, answers))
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
        verdict: verdicts.get(step.grantId) ?? "unclear",
        standalone: grant?.standalone ?? true,
        cost: costFor(cost, answers.homeType),
        ber: berFor(ber.get(step.grantId)),
      };
    });
}
