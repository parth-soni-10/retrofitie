import type { GrantEntry, HomeType, StackingEntry } from "@/lib/config";
import type { PlanStep, PlanTotals } from "./types";

/**
 * A grant amount we can take off the total.
 *
 * Only a verified fixed euro amount works. A percentage, a per-unit rate or a
 * cap needs a basis or a quantity the questionnaire never collects, so treating
 * the stored number as money off would be a guess dressed up as arithmetic.
 */
function fixedAmount(
  grant: GrantEntry | undefined,
  homeType: HomeType | null,
): number | null {
  if (grant?.status !== "VERIFIED" || grant.amountType !== "fixed") {
    return null;
  }

  if (homeType) {
    const amount = grant.amountByHomeType?.[homeType];
    if (amount !== null && amount !== undefined) return amount;
  }

  return grant.amountEur;
}

/**
 * A stacking rule is unresolved until its relationship is verified. A combined
 * cap also needs the real ceiling.
 */
function stackingIsPending(rule: StackingEntry): boolean {
  return (
    rule.status !== "VERIFIED" ||
    rule.rule === null ||
    (rule.rule === "combined_cap" && rule.capEur === null)
  );
}

/**
 * The bottom line for the plan as a whole.
 *
 * Every included figure has to be real before a sum appears: a pending cost or
 * an unverified amount makes the total incomplete and names the step, rather
 * than dropping it and quietly showing a smaller number.
 */
export function totalsFor(
  plan: readonly PlanStep[],
  grants: readonly GrantEntry[],
  stacking: readonly StackingEntry[] = [],
  homeType: HomeType | null = null,
): PlanTotals {
  const byId = new Map(grants.map((grant) => [grant.id, grant]));

  // A top-up is money off a job that is already counted, not another job.
  const costSteps = plan.filter((step) => step.standalone);
  const missingCosts = costSteps
    .filter((step) => step.cost.status !== "range")
    .map((step) => step.name);

  let low = 0;
  let high = 0;
  for (const step of costSteps) {
    if (step.cost.status !== "range") continue;
    low += step.cost.low;
    high += step.cost.high;
  }

  // Only grants marked Meets the rules are money off the bill. Unclear or
  // likely grants stay in the plan but do not count until they are resolved.
  const eligibleGrantSteps = plan.filter(
    (step) => step.kind === "grant" && step.verdict === "eligible",
  );
  const missingGrants = eligibleGrantSteps
    .filter((step) => fixedAmount(byId.get(step.grantId), homeType) === null)
    .map((step) => step.name);

  // A stacking rule only matters if at least two of its eligible grants are in
  // the plan; until it is verified we cannot say whether they add up.
  const included = new Set(eligibleGrantSteps.map((step) => step.grantId));
  const relevantStacking = stacking.filter(
    (rule) => rule.grantIds.filter((id) => included.has(id)).length >= 2,
  );
  const missingStacking = relevantStacking
    .filter(stackingIsPending)
    .map((rule) => rule.label);

  const cost =
    missingCosts.length > 0
      ? { status: "incomplete" as const, missing: missingCosts }
      : { status: "complete" as const, low, high };

  if (
    cost.status === "incomplete" ||
    missingGrants.length > 0 ||
    missingStacking.length > 0
  ) {
    return {
      cost,
      net: { status: "incomplete", missingGrants, missingStacking },
    };
  }

  let grantTotal = eligibleGrantSteps.reduce(
    (sum, step) => sum + (fixedAmount(byId.get(step.grantId), homeType) ?? 0),
    0,
  );

  for (const rule of relevantStacking) {
    if (rule.rule !== "combined_cap" || rule.capEur === null) continue;

    const groupTotal = rule.grantIds
      .filter((id) => included.has(id))
      .reduce(
        (sum, id) => sum + (fixedAmount(byId.get(id), homeType) ?? 0),
        0,
      );

    if (groupTotal > rule.capEur) grantTotal -= groupTotal - rule.capEur;
  }

  return {
    cost,
    net: {
      status: "complete",
      low: low - grantTotal,
      high: high - grantTotal,
      grants: grantTotal,
    },
  };
}
