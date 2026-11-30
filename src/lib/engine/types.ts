import type {
  BerImpactEntry,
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
 * unsupported the engine has no implementation for this rule type yet
 */
export type UnknownReason = "unverified" | "unsure" | "unsupported";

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
 * A step's cost, in the only two states that exist: a checked range, or none
 * yet. A half-filled range is not a state the page has to handle.
 */
export type PlanCost =
  | { status: "pending" }
  | { status: "range"; low: number; high: number; checked: string };

/** A checked BER range, an entry still being verified, or no BER entry at all. */
export type PlanBer =
  | { status: "none" }
  | { status: "pending" }
  | {
      status: "estimate";
      bandLow: number;
      bandHigh: number;
      savingLow: number;
      savingHigh: number;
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
  ber: PlanBer;
};

/** A sum that either has every figure it needs, or names what is missing. */
export type CostTotal =
  | { status: "complete"; low: number; high: number }
  | { status: "incomplete"; missing: string[] };

export type NetTotal =
  | { status: "complete"; low: number; high: number; grants: number }
  | {
      status: "incomplete";
      /** Missing costs are not repeated here; CostTotal already names them. */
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
  berImpact: readonly BerImpactEntry[];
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
