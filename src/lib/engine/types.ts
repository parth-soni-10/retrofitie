import type {
  CostEntry,
  EligibilityEntry,
  GrantEntry,
  PlanConfig,
  StackingEntry,
} from "@/lib/config";
import type { QuestionId } from "@/lib/questionnaire/schema";

export type Verdict = "eligible" | "likely" | "unclear" | "not_eligible";

export type RuleOutcome = "pass" | "fail" | "unknown";

/**
 * Why a rule could not be decided.
 *
 * unverified  the threshold in /config is still null, so a number would be a guess
 * unsure      the household said "not sure", or the answer is missing
 * after_works the answer does not meet the condition now, but planned
 *             insulation may change the post-works result
 * unsupported the engine has no implementation for this rule type yet
 */
export type UnknownReason =
  | "unverified"
  | "unsure"
  | "after_works"
  | "unsupported";

export type RuleResult = {
  outcome: RuleOutcome;
  reason?: UnknownReason;
};

export type GrantResult = {
  grantId: string;
  verdict: Verdict;
  rules: RuleResult[];
};

/**
 * A step's cost: a checked figure, no entry at all, or an entry whose figure
 * has not been checked. A median is one checked figure, not a zero-width
 * range; a half-filled range is not a state the page has to handle.
 */
export type PlanCost =
  | { status: "none" }
  | { status: "pending" }
  | {
      status: "checked";
      low: number;
      high: number;
      checked: string;
      median: boolean;
    };

export type PlanStep = {
  grantId: string;
  name: string;
  description: string;
  kind: GrantEntry["kind"];
  verdict: Verdict;
  /** False for top-ups: money off a job already in the plan, not its own cost. */
  standalone: boolean;
  cost: PlanCost;
};

/**
 * A sum that either has every figure it needs, or names what is missing.
 *
 * "median" means every cost is a published median. "range" is any other
 * combination, including a plan that mixes medians with checked ranges.
 */
export type CostBasis = "range" | "median";

export type CostTotal =
  | { status: "complete"; low: number; high: number; basis: CostBasis }
  | { status: "incomplete"; missing: string[] };

export type NetTotal =
  | {
      status: "complete";
      low: number;
      high: number;
      grants: number;
      basis: CostBasis;
    }
  | {
      status: "incomplete";
      /**
       * Eligible grants with no fixed amount. This includes caps and ranges,
       * not just amounts that are still unchecked.
       */
      missingGrants: string[];
      missingStacking: string[];
    };

export type PlanTotals = {
  cost: CostTotal;
  net: NetTotal;
};

/** Everything the engine is allowed to read. Passed in, never imported. */
export type EngineData = {
  grants: readonly GrantEntry[];
  eligibility: readonly EligibilityEntry[];
  costs: readonly CostEntry[];
  stacking: readonly StackingEntry[];
  plan: PlanConfig;
};

export type EngineResult = {
  grants: GrantResult[];
  plan: PlanStep[];
  /** The plan's sums, or why they cannot be shown yet. */
  totals: PlanTotals;
  /** Questions answered "not sure", in questionnaire order. */
  unsureFields: QuestionId[];
  summary: {
    eligible: number;
    unclear: number;
    /** Grants whose amount is a real, verified figure. Never inferred. */
    amountsConfirmed: number;
  };
};
