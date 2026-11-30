import { isUnsure, questions } from "@/lib/questionnaire/questions";
import type { DraftAnswers } from "@/lib/questionnaire/schema";
import { evaluateGrant } from "./eligibility";
import { buildPlan } from "./plan";
import { totalsFor } from "./totals";
import type { EngineData, EngineResult } from "./types";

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

  const amountsConfirmed = data.grants.filter(
    (grant) =>
      grant.status === "VERIFIED" &&
      (grant.amountEur !== null ||
        Object.values(grant.amountRangeByHomeType ?? {}).some(
          ([low, high]) => low !== null && high !== null,
        ) ||
        Object.values(grant.amountByHomeType ?? {}).some(
          (amount) => amount !== null && amount !== undefined,
        )),
  ).length;

  // Questionnaire order, so the list reads in the order the questions were
  // asked rather than the order the object happened to be built in.
  const unsureFields = questions
    .map((question) => question.id)
    .filter((id) => isUnsure(answers[id]));

  const plan = buildPlan(data, grants, answers);

  return {
    grants,
    plan,
    totals: totalsFor(plan, data.grants, data.stacking, answers.homeType),
    unsureFields,
    summary: {
      eligible: grants.filter((grant) => grant.verdict === "eligible").length,
      unclear: grants.filter((grant) => grant.verdict === "unclear").length,
      amountsConfirmed,
    },
  };
}
