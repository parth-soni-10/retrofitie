import type { GrantEntry, StackingEntry } from "@/lib/config";
import type { NetTotal, PlanStep, PlanTotals } from "./types";

/**
 * A grant amount we can take off a total.
 *
 * Only a fixed euro amount works. A percentage, a per-unit rate or a cap needs
 * a basis or a quantity the questionnaire never collects, so treating the
 * stored number as money off would be a guess dressed up as arithmetic.
 */
function fixedAmount(grant: GrantEntry | undefined): number | null {
  if (!grant) return null;
  if (grant.status !== "VERIFIED") return null;
  if (grant.amountEur === null) return null;
  if (grant.amountType !== "fixed") return null;
  return grant.amountEur;
}

/**
 * The bottom line for the plan as a whole.
 *
 * Every included figure has to be real before a sum appears: a pending cost or
 * an unverified amount makes the total incomplete and names the step, rather
 * than dropping it and quietly showing a smaller number.
 */
function blocksTotal(rule: StackingEntry): boolean {
  if (rule.status !== "VERIFIED" || rule.rule === null) return true;
  return rule.rule === "combined_cap" && rule.capEur === null;
}

function incompleteNet(
  missingCosts: string[],
  missingGrants: string[],
  missingStacking: string[],
): NetTotal {
  return {
    status: "incomplete",
    missingCosts,
    missingGrants,
    ...(missingStacking.length > 0 ? { missingStacking } : {}),
  };
}

export function totalsFor(
  plan: readonly PlanStep[],
  grants: readonly GrantEntry[],
  stacking: readonly StackingEntry[] = [],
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

  // Scheme routes and loans are not money off the bill; only grants are.
  const grantSteps = plan.filter((step) => step.kind === "grant");
  const missingGrants = grantSteps
    .filter((step) => fixedAmount(byId.get(step.grantId)) === null)
    .map((step) => step.name);

  // A stacking rule only matters if at least two of its grants are in the
  // plan; until it is verified we cannot say whether the grants add up.
  const included = new Set(grantSteps.map((step) => step.grantId));
  const relevant = stacking.filter(
    (rule) => rule.grantIds.filter((id) => included.has(id)).length >= 2,
  );
  const missingStacking = relevant
    .filter((rule) => blocksTotal(rule))
    .map((rule) => rule.label);

  if (missingCosts.length > 0) {
    return {
      cost: { status: "incomplete", missing: missingCosts },
      net: incompleteNet(missingCosts, missingGrants, missingStacking),
    };
  }

  const cost = { status: "complete" as const, low, high };

  if (missingGrants.length > 0 || missingStacking.length > 0) {
    return {
      cost,
      net: incompleteNet([], missingGrants, missingStacking),
    };
  }

  let grantTotal = grantSteps.reduce(
    (sum, step) => sum + (fixedAmount(byId.get(step.grantId)) ?? 0),
    0,
  );

  for (const rule of relevant) {
    if (rule.rule !== "combined_cap" || rule.capEur === null) continue;

    const groupTotal = rule.grantIds
      .filter((id) => included.has(id))
      .reduce((sum, id) => sum + (fixedAmount(byId.get(id)) ?? 0), 0);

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
