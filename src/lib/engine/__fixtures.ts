import type {
  BerImpactEntry,
  CostEntry,
  EligibilityEntry,
  EligibilityRule,
  GrantEntry,
  HomeType,
  PlanConfig,
} from "@/lib/config";
import type { DraftAnswers } from "@/lib/questionnaire/schema";
import type { EngineData, GrantResult } from "./types";

/**
 * Test-only builders.
 *
 * Fixtures are verified on purpose: the shipped config is all null (that is the
 * point of the gate), so pass/fail logic can only be exercised against values
 * that are known to be real.
 */

const PROVENANCE = {
  sourceUrl: "https://www.seai.ie/grants/home-energy-grants",
  sourceQuote: "Fixture wording, verified for tests only",
  lastVerified: "2026-11-29",
  status: "VERIFIED" as const,
  effectiveFrom: null,
  validUntil: null,
};

export function makeGrant(
  overrides: Partial<GrantEntry> & { id: string },
): GrantEntry {
  return Object.assign(
    {
      name: overrides.id,
      description: `${overrides.id} description`,
      kind: "grant" as const,
      amountEur: 1500,
      amountType: "fixed" as const,
      unit: null,
      standalone: true,
      eligibility: { ruleSetId: overrides.id, summary: "summary" },
      ...PROVENANCE,
    },
    overrides,
  );
}

export function makeRule(
  type: EligibilityRule["type"],
  value: EligibilityRule["value"],
  id = "rule",
): EligibilityRule {
  return {
    id,
    type,
    value,
    explanation: "test explanation",
    note: "test rule",
  };
}

export function makeRuleSet(
  grantId: string,
  rules: EligibilityRule[],
  unknownAnswerBehaviour: EligibilityEntry["unknownAnswerBehaviour"] = "unclear",
): EligibilityEntry {
  return {
    ruleSetId: grantId,
    grantId,
    rules,
    unknownAnswerBehaviour,
    ...PROVENANCE,
  };
}

const HOME_TYPES: HomeType[] = [
  "detached",
  "semi_detached",
  "mid_terrace",
  "end_terrace",
  "apartment",
  "other",
];

export function makeCost(
  id: string,
  ranges: Partial<Record<HomeType, [number | null, number | null]>> = {},
): CostEntry {
  const costRangeEur = Object.fromEntries(
    HOME_TYPES.map((type) => [type, ranges[type] ?? [null, null]]),
  ) as CostEntry["costRangeEur"];

  return {
    id,
    name: id,
    description: `${id} cost`,
    amountEur: null,
    amountType: null,
    unit: null,
    costRangeEur,
    ...PROVENANCE,
  };
}

export function makeBer(
  id: string,
  bandSteps: [number | null, number | null],
  saving: [number | null, number | null],
  status: BerImpactEntry["status"] = "VERIFIED",
): BerImpactEntry {
  return {
    id,
    name: id,
    description: `${id} BER`,
    bandSteps,
    annualSavingPercent: saving,
    method: "Fixture method",
    ...PROVENANCE,
    status,
  };
}

const EMPTY_PLAN: PlanConfig = {
  works: {},
  alwaysInclude: [],
  steps: [],
};

export function makeData(overrides: Partial<EngineData> = {}): EngineData {
  return Object.assign(
    {
      grants: [],
      eligibility: [],
      costs: [],
      berImpact: [],
      stacking: [],
      plan: EMPTY_PLAN,
    } satisfies EngineData,
    overrides,
  );
}

const ANSWERS: DraftAnswers = {
  homeType: "semi_detached",
  buildYear: "1940_1970",
  wallType: "cavity",
  atticInsulation: "none",
  windowType: "single",
  heatingFuel: "oil",
  heatLossIndicator: "2_3_or_lower",
  berRating: "d",
  hasSolarPv: "no",
  intendedWorks: ["attic", "heat_pump"],
  previousGrants: ["none"],
  propertyUse: "owner_occupier",
  welfarePayment: "no",
};

export function answers(overrides: Partial<DraftAnswers> = {}): DraftAnswers {
  return Object.assign({}, ANSWERS, overrides);
}

export function results(
  entries: Record<string, GrantResult["verdict"]>,
): GrantResult[] {
  return Object.entries(entries).map(([grantId, verdict]) => ({
    grantId,
    verdict,
    rules: [],
  }));
}
