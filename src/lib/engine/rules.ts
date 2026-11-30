import type { EligibilityRule } from "@/lib/config";
import { NOT_SURE, type DraftAnswers } from "@/lib/questionnaire/schema";
import type { RuleOutcome, RuleResult, UnknownReason } from "./types";

/**
 * One eligibility rule against one set of answers.
 *
 * The order of the first two checks is the whole safety story: a rule whose
 * threshold is still null is never evaluated, because every comparison against
 * a guessed number would be a guess too. It reports "unverified" and the
 * verdict stays unclear no matter what the household answered.
 */

/** [earliest, latest] a house could be, given the decade band. */
const BUILD_YEAR_BAND: Record<string, [number, number]> = {
  before_1940: [1850, 1939],
  "1940_1970": [1940, 1970],
  "1971_1990": [1971, 1990],
  "1991_2005": [1991, 2005],
  "2006_2015": [2006, 2015],
  "2016_or_later": [2016, 2100],
};

const BER_BANDS = ["a", "b", "c", "d", "e", "f", "g"] as const;

/** Each value already includes the condition that makes the payment qualify. */
const QUALIFYING_WELFARE_PAYMENTS: ReadonlySet<string> = new Set([
  "fuel_or_family_payment",
  "jobseekers_6m_child_under_7",
  "disability_6m_child_under_7",
  "carers_living_with_cared_person",
]);

/**
 * Rules whose condition comes entirely from the answer. There is no threshold
 * in config for them to be missing, so a null value is not a gap.
 */
const ANSWER_ONLY: ReadonlySet<EligibilityRule["type"]> = new Set([
  "receivesQualifyingWelfarePayment",
  "previousGrantNotReceivedSince",
  "fabricInsulationGood",
]);

function result(outcome: RuleOutcome, reason?: UnknownReason): RuleResult {
  return reason ? { outcome, reason } : { outcome };
}

/** A rule value as a list, whether the author wrote one string or an array. */
function asList(value: EligibilityRule["value"]): string[] | null {
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return null;

  const items = value.filter((item): item is string => typeof item === "string");
  return items.length > 0 ? items : null;
}

function berIndex(value: string): number {
  return (BER_BANDS as readonly string[]).indexOf(value);
}

/** Answer must be one of the allowed values, or there is nothing to compare. */
function answerIn(
  rule: EligibilityRule,
  answer: string | undefined,
): RuleResult {
  const allowed = asList(rule.value);
  if (!allowed) return result("unknown", "unverified");
  if (!answer || answer === NOT_SURE) return result("unknown", "unsure");

  return result(allowed.includes(answer) ? "pass" : "fail");
}

function compareBuildYear(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const band = answers.buildYear ? BUILD_YEAR_BAND[answers.buildYear] : undefined;
  if (!band) return result("unknown", "unsure");

  const limit = Number(rule.value);
  if (!Number.isFinite(limit)) return result("unknown", "unverified");

  // A band that straddles the cut-off cannot be answered either way: the house
  // might be on either side of it.
  if (rule.type === "yearBuiltBefore") {
    if (band[1] < limit) return result("pass");
    if (band[0] >= limit) return result("fail");
    return result("unknown", "unsure");
  }

  if (band[0] > limit) return result("pass");
  if (band[1] <= limit) return result("fail");
  return result("unknown", "unsure");
}

function compareBer(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const target = typeof rule.value === "string" ? rule.value : null;
  const targetIndex = target ? berIndex(target) : -1;
  if (targetIndex === -1) return result("unknown", "unverified");

  const current = answers.berRating;
  if (!current || current === NOT_SURE || current === "none") {
    return result("unknown", "unsure");
  }

  const currentIndex = berIndex(current);

  // Reaching B2 depends on the works done. Only a home already at the target
  // can be called now; everything else waits for the plan.
  if (rule.type === "berTargetReachable") {
    return currentIndex <= targetIndex
      ? result("pass")
      : result("unknown", "unsure");
  }

  return currentIndex >= targetIndex ? result("pass") : result("fail");
}

function knownPreviousGrants(answers: DraftAnswers): string[] | null {
  const previous = answers.previousGrants;
  if (!previous || previous.length === 0 || previous.includes(NOT_SURE)) {
    return null;
  }
  // The UI keeps "none" exclusive. A hand-edited link can still contain both,
  // and that answer cannot support either a pass or a fail.
  if (previous.includes("none") && previous.length > 1) return null;
  return previous;
}

function compareMeasures(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const required = asList(rule.value);
  if (!required) return result("unknown", "unverified");

  const works = answers.intendedWorks;
  if (!works || works.length === 0 || works.includes(NOT_SURE)) {
    return result("unknown", "unsure");
  }

  return result(
    works.some((work) => required.includes(work)) ? "pass" : "fail",
  );
}

export function evaluateRule(
  rule: EligibilityRule,
  answers: DraftAnswers,
  ruleSetVerified = true,
): RuleResult {
  // Nothing to verify: this rule is always satisfied.
  if (rule.type === "always") return result("pass");

  // A value that exists but belongs to an unverified rule set is still a number
  // nobody has checked, so it is treated exactly like null.
  if (!ruleSetVerified) return result("unknown", "unverified");
  if (rule.value === null && !ANSWER_ONLY.has(rule.type)) {
    return result("unknown", "unverified");
  }

  switch (rule.type) {
    case "yearBuiltBefore":
    case "yearBuiltAfter":
      return compareBuildYear(rule, answers);
    case "berAtOrWorseThan":
    case "berTargetReachable":
      return compareBer(rule, answers);
    case "propertyUseIn":
      return answerIn(rule, answers.propertyUse);
    case "wallTypeIn":
      return answerIn(rule, answers.wallType);
    case "atticInsulationIn":
      return answerIn(rule, answers.atticInsulation);
    case "windowTypeIn":
      return answerIn(rule, answers.windowType);
    case "mainHeatingFuelIn":
      return answerIn(rule, answers.heatingFuel);
    case "previousGrantNotReceivedSince": {
      // "None" rules the look-back window out entirely. A past grant does not,
      // because the questionnaire asks whether, not when.
      const previous = knownPreviousGrants(answers);
      if (!previous) return result("unknown", "unsure");
      if (previous.includes("none")) return result("pass");
      if (rule.value === null) return result("unknown", "unverified");
      return result("unknown", "unsure");
    }
    case "previousGrantNotReceived": {
      const excluded = asList(rule.value);
      if (!excluded) return result("unknown", "unverified");

      const previous = knownPreviousGrants(answers);
      if (!previous) return result("unknown", "unsure");
      if (previous.includes("none")) return result("pass");

      return result(
        previous.some((grant) => excluded.includes(grant)) ? "fail" : "pass",
      );
    }
    case "previousGrantIn": {
      const required = asList(rule.value);
      if (!required) return result("unknown", "unverified");

      const previous = knownPreviousGrants(answers);
      if (!previous) return result("unknown", "unsure");

      return result(
        previous.some((grant) => required.includes(grant)) ? "pass" : "fail",
      );
    }
    case "doesNotIncludeMeasure": {
      const blocked = asList(rule.value);
      if (!blocked) return result("unknown", "unverified");

      const works = answers.intendedWorks;
      if (!works || works.length === 0 || works.includes(NOT_SURE)) {
        return result("unknown", "unsure");
      }

      return result(
        works.some((work) => blocked.includes(work)) ? "fail" : "pass",
      );
    }
    case "fabricInsulationGood": {
      const rating = answers.fabricRating;
      const previous = knownPreviousGrants(answers);
      const hli = answers.heatLossIndicator;

      const previousWall = previous?.some((grant) =>
        ["cavity_wall", "internal_wall", "external_wall"].includes(grant),
      );

      // The three official routes. A prior grant only counts when it covers
      // both the attic and a wall, not one of them on its own.
      if (previous?.includes("attic") && previousWall) return result("pass");
      if (rating === "both_good") return result("pass");
      if (hli === "2_3_or_lower") return result("pass");

      // Insulation in the same project can still change the post-works heat
      // loss result, so this condition is not ruled out from the survey.
      return result(
        "unknown",
        rating === "needs_improvement" ? "after_works" : "unsure",
      );
    }
    case "berImprovementAtLeast": {
      const limit = Number(rule.value);
      if (!Number.isFinite(limit)) return result("unknown", "unverified");

      if (answers.berImprovement === "yes") return result("pass");
      if (answers.berImprovement === "no") return result("fail");
      return result("unknown", "unsure");
    }
    case "heatLossIndicatorAtMost": {
      const limit = Number(rule.value);
      if (!Number.isFinite(limit)) return result("unknown", "unverified");

      const band = answers.buildYear
        ? BUILD_YEAR_BAND[answers.buildYear]
        : undefined;
      // A home built from 2007 can self-declare: SEAI treats the fabric as
      // likely sufficient without measuring the HLI.
      if (band && band[0] >= 2007) return result("pass");

      const answer = answers.heatLossIndicator;
      if (!answer || answer === NOT_SURE || answer === "not_assessed") {
        return result("unknown", "unsure");
      }
      if (answer === "2_3_or_lower") return result("pass");

      // Above the limit, fabric works can still bring it down. Never rule the
      // heat pump out on a number the household may be able to change.
      return result("unknown", "unsure");
    }
    case "receivesQualifyingWelfarePayment": {
      const payment = answers.welfarePayment;
      if (!payment || payment === NOT_SURE) return result("unknown", "unsure");
      return result(
        QUALIFYING_WELFARE_PAYMENTS.has(payment) ? "pass" : "fail",
      );
    }
    case "requiresMeasure":
    case "requiresAnyMeasure":
      return compareMeasures(rule, answers);
    // Named rather than defaulted: adding a rule type to the config now fails
    // this switch at compile time instead of silently becoming "unsupported".
    case "minFloorAreaM2":
    case "maxFloorAreaM2":
      return result("unknown", "unsupported");
  }
}
