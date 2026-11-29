import type { EligibilityEntry, GrantEntry } from "@/lib/config";
import type { DraftAnswers } from "@/lib/questionnaire/schema";
import { evaluateRule } from "./rules";
import type { GrantResult } from "./types";

/**
 * One grant's verdict.
 *
 * A single failed rule is decisive. Everything else depends on why a rule could
 * not be answered: a gap in our own config can never lift a grant above
 * "unclear", while the household's own uncertainty defers to the rule set's
 * unknownAnswerBehaviour, which is written per scheme.
 */
export function evaluateGrant(
  grant: GrantEntry,
  ruleSet: EligibilityEntry | undefined,
  answers: DraftAnswers,
): GrantResult {
  if (!ruleSet) {
    return { grantId: grant.id, verdict: "unclear", rules: [] };
  }

  const verified = ruleSet.status === "VERIFIED";
  const rules = ruleSet.rules.map((rule) =>
    evaluateRule(rule, answers, verified),
  );

  if (rules.some((rule) => rule.outcome === "fail")) {
    return { grantId: grant.id, verdict: "not_eligible", rules };
  }

  const unknown = rules.filter((rule) => rule.outcome === "unknown");
  if (unknown.length === 0) {
    return { grantId: grant.id, verdict: "eligible", rules };
  }

  const ourGap = unknown.some(
    (rule) => rule.reason === "unverified" || rule.reason === "unsupported",
  );

  return {
    grantId: grant.id,
    verdict: ourGap ? "unclear" : ruleSet.unknownAnswerBehaviour,
    rules,
  };
}
