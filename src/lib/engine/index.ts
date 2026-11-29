import { isUnsure } from "@/lib/questionnaire/questions";
import type { DraftAnswers, QuestionId } from "@/lib/questionnaire/schema";
import { evaluateGrant } from "./eligibility";
import { buildPlan } from "./plan";
import type { EngineData, EngineResult, Verdict } from "./types";

export type * from "./types";

/**
 * The whole result for one set of answers.
 *
 * The engine receives its data and returns it transformed; it imports no config
 * and holds no state, which is what makes every rule above testable without
 * touching the shipped files.
 */
export function buildResult(
  answers: DraftAnswers,
  data: EngineData,
): EngineResult {
  const ruleSets = new Map(
    data.eligibility.map((entry) => [entry.ruleSetId, entry]),
  );

  const grants = data.grants.map((grant) =>
    evaluateGrant(grant, ruleSets.get(grant.eligibility.ruleSetId), answers),
  );

  const counts: Record<Verdict, number> = {
    eligible: 0,
    likely: 0,
    unclear: 0,
    not_eligible: 0,
  };

  for (const grant of grants) counts[grant.verdict] += 1;

  const amountsConfirmed = data.grants.filter(
    (grant) => grant.status === "VERIFIED" && grant.amountEur !== null,
  ).length;

  const unsureFields = Object.entries(answers)
    .filter(([, value]) => isUnsure(value))
    .map(([field]) => field as QuestionId);

  return {
    grants,
    plan: buildPlan(data, grants, answers),
    unsureFields,
    summary: {
      tracked: data.grants.length,
      eligible: counts.eligible,
      likely: counts.likely,
      unclear: counts.unclear,
      notEligible: counts.not_eligible,
      amountsConfirmed,
    },
  };
}
