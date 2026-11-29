import type {
  CostEntry,
  EligibilityEntry,
  EligibilityRule,
  GrantEntry,
  PlanConfig,
} from "@/lib/config";
import type { QuestionId } from "@/lib/questionnaire/schema";

export type Verdict = "eligible" | "likely" | "unclear" | "not_eligible";

export type RuleOutcome = "pass" | "fail" | "unknown";

/**
 * Why a rule could not be decided.
 *
 * unverified  the threshold in /config is still null, so a number would be a guess
 * unsure      the household said "not sure", or the answer is missing
 * unsupported the engine has no implementation for this rule type yet
 */
export type UnknownReason = "unverified" | "unsure" | "unsupported";

export type RuleResult = {
  ruleId: string;
  type: EligibilityRule["type"];
  outcome: RuleOutcome;
  reason?: UnknownReason;
};

export type GrantResult = {
  grantId: string;
  verdict: Verdict;
  rules: RuleResult[];
};

export type MoneyRange = {
  low: number | null;
  high: number | null;
};

export type PlanStep = {
  grantId: string;
  name: string;
  description: string;
  kind: GrantEntry["kind"];
  order: number;
  verdict: Verdict;
  cost: MoneyRange;
  /** Provenance for the range, shown only when the range itself is real. */
  costSource: string | null;
  costChecked: string | null;
};

/** Everything the engine is allowed to read. Passed in, never imported. */
export type EngineData = {
  grants: readonly GrantEntry[];
  eligibility: readonly EligibilityEntry[];
  costs: readonly CostEntry[];
  plan: PlanConfig;
};

export type EngineResult = {
  grants: GrantResult[];
  plan: PlanStep[];
  /** Questions answered "not sure", in the order the engine saw them. */
  unsureFields: QuestionId[];
  summary: {
    tracked: number;
    eligible: number;
    likely: number;
    unclear: number;
    notEligible: number;
    /** Grants whose amount is a real, verified figure. Never inferred. */
    amountsConfirmed: number;
  };
};
