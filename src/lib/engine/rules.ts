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

/**
 * Rules whose condition comes entirely from the answer. There is no threshold
 * in config for them to be missing, so a null value is not a gap.
 */
const ANSWER_ONLY: ReadonlySet<EligibilityRule["type"]> = new Set([
  "noSolarPvInstalled",
  "receivesQualifyingWelfarePayment",
  "previousGrantNotReceivedSince",
]);

function make(
  rule: EligibilityRule,
  outcome: RuleOutcome,
  reason?: UnknownReason,
): RuleResult {
  return { ruleId: rule.id, type: rule.type, outcome, reason };
}

function stringList(value: EligibilityRule["value"]): string[] | null {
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
  const allowed = stringList(rule.value);
  if (!allowed) return make(rule, "unknown", "unverified");
  if (!answer || answer === NOT_SURE) return make(rule, "unknown", "unsure");

  return make(rule, allowed.includes(answer) ? "pass" : "fail");
}

function compareBuildYear(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const band = answers.buildYear ? BUILD_YEAR_BAND[answers.buildYear] : undefined;
  if (!band) return make(rule, "unknown", "unsure");

  const limit = Number(rule.value);
  if (!Number.isFinite(limit)) return make(rule, "unknown", "unverified");

  // A band that straddles the cut-off cannot be answered either way: the house
  // might be on either side of it.
  if (rule.type === "yearBuiltBefore") {
    if (band[1] < limit) return make(rule, "pass");
    if (band[0] >= limit) return make(rule, "fail");
    return make(rule, "unknown", "unsure");
  }

  if (band[0] > limit) return make(rule, "pass");
  if (band[1] <= limit) return make(rule, "fail");
  return make(rule, "unknown", "unsure");
}

function compareBer(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const target = typeof rule.value === "string" ? rule.value : null;
  if (!target || berIndex(target) === -1) {
    return make(rule, "unknown", "unverified");
  }

  const current = answers.berRating;
  if (!current || current === NOT_SURE || current === "none") {
    return make(rule, "unknown", "unsure");
  }

  return make(
    rule,
    berIndex(current) >= berIndex(target) ? "pass" : "fail",
  );
}

function compareBerTarget(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const target = typeof rule.value === "string" ? rule.value : null;
  if (!target || berIndex(target) === -1) {
    return make(rule, "unknown", "unverified");
  }

  const current = answers.berRating;
  if (!current || current === NOT_SURE || current === "none") {
    return make(rule, "unknown", "unsure");
  }

  // Reaching B2 depends on the works done. Only a home already at or above the
  // target can be called now; everything else waits for the plan.
  return berIndex(current) <= berIndex(target)
    ? make(rule, "pass")
    : make(rule, "unknown", "unsure");
}

function compareMeasures(
  rule: EligibilityRule,
  answers: DraftAnswers,
): RuleResult {
  const required =
    stringList(rule.value) ??
    (typeof rule.value === "string" ? [rule.value] : null);
  if (!required) return make(rule, "unknown", "unverified");

  const works = answers.intendedWorks;
  if (!works || works.length === 0 || works.includes(NOT_SURE)) {
    return make(rule, "unknown", "unsure");
  }

  return make(
    rule,
    works.some((work) => required.includes(work)) ? "pass" : "fail",
  );
}

export function evaluateRule(
  rule: EligibilityRule,
  answers: DraftAnswers,
  ruleSetVerified = true,
): RuleResult {
  // Nothing to verify: this rule is always satisfied.
  if (rule.type === "always") return make(rule, "pass");

  // A value that exists but belongs to an unverified rule set is still a number
  // nobody has checked, so it is treated exactly like null.
  if (!ruleSetVerified) return make(rule, "unknown", "unverified");
  if (rule.value === null && !ANSWER_ONLY.has(rule.type)) {
    return make(rule, "unknown", "unverified");
  }

  switch (rule.type) {
    case "yearBuiltBefore":
    case "yearBuiltAfter":
      return compareBuildYear(rule, answers);
    case "berAtOrWorseThan":
      return compareBer(rule, answers);
    case "berTargetReachable":
      return compareBerTarget(rule, answers);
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
    case "noSolarPvInstalled": {
      if (answers.hasSolarPv === "no") return make(rule, "pass");
      if (answers.hasSolarPv === "yes") return make(rule, "fail");
      return make(rule, "unknown", "unsure");
    }
    case "previousGrantNotReceivedSince": {
      // "None" rules the look-back window out entirely. A past grant does not,
      // because the questionnaire asks whether, not when.
      if (answers.previousGrants === "none") return make(rule, "pass");
      if (rule.value === null) return make(rule, "unknown", "unverified");
      return make(rule, "unknown", "unsure");
    }
    case "receivesQualifyingWelfarePayment": {
      if (answers.welfarePayment === "yes") return make(rule, "pass");
      if (answers.welfarePayment === "no") return make(rule, "fail");
      return make(rule, "unknown", "unsure");
    }
    case "requiresMeasure":
    case "requiresAnyMeasure":
      return compareMeasures(rule, answers);
    default:
      // A rule type this engine has not implemented. Reporting a verdict would
      // be inventing one, so it stays unknown.
      return make(rule, "unknown", "unsupported");
  }
}
