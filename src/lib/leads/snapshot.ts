import { config } from "@/lib/config";
import {
  buildResult,
  type PlanBer,
  type PlanCost,
  type PlanStep,
  type Verdict,
} from "@/lib/engine";
import type { Answers } from "@/lib/questionnaire/schema";

export type LeadPlanStep = {
  grantId: string;
  name: string;
  kind: PlanStep["kind"];
  verdict: Verdict;
  standalone: boolean;
  cost: PlanCost;
  ber: PlanBer;
};

export type LeadPlanSnapshot = {
  configVersion: string;
  summary: {
    eligible: number;
    unclear: number;
    amountsConfirmed: number;
  };
  plan: LeadPlanStep[];
};

/**
 * Store the plan the household saw, not a pointer to config that may change
 * before the lead is handled. The snapshot has no contact details of its own;
 * those live in their own columns.
 */
export function buildLeadSnapshot(answers: Answers): LeadPlanSnapshot {
  const result = buildResult(answers, config);

  return {
    configVersion: config.meta.configVersion,
    summary: result.summary,
    plan: result.plan.map((step) => ({
      grantId: step.grantId,
      name: step.name,
      kind: step.kind,
      verdict: step.verdict,
      standalone: step.standalone,
      cost: step.cost,
      ber: step.ber,
    })),
  };
}
