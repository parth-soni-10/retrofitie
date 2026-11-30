import { z } from "zod";

/**
 * Schemas for every file in /config.
 *
 * These are the contract between the data files and the app. The same schemas
 * are used by the `check:config` script and by the runtime loader, so a bad
 * config edit fails the same way in both places.
 */

/** Dates are always ISO calendar dates, never timestamps. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date in YYYY-MM-DD form");

/** Deliberately avoids z.url() so this keeps working across Zod majors. */
const httpUrl = z
  .string()
  .regex(/^https?:\/\//, "Must start with http:// or https://");

export const configStatus = z.enum(["NEEDS_VERIFICATION", "VERIFIED"]);
export type ConfigStatus = z.infer<typeof configStatus>;

/** A grant is either a fixed sum or a ceiling; nothing else is deducted. */
export const amountType = z.enum(["fixed", "cap"]);
export type AmountType = z.infer<typeof amountType>;

export const homeType = z.enum([
  "detached",
  "semi_detached",
  "mid_terrace",
  "end_terrace",
  "apartment",
  "other",
]);
export type HomeType = z.infer<typeof homeType>;

/** [low, high] in euro. Both null until the figure is verified. */
export const eurRange = z.tuple([z.number().nullable(), z.number().nullable()]);
export type EurRange = z.infer<typeof eurRange>;

/** Fields every config entry carries so the UI can always show provenance. */
const provenance = {
  sourceUrl: httpUrl.nullable(),
  /** The words on the source page that the figure was read from. */
  sourceQuote: z.string().min(1).nullable().default(null),
  lastVerified: isoDate,
  status: configStatus,
  effectiveFrom: isoDate.nullable().default(null),
  validUntil: isoDate.nullable().default(null),
};

/** A source-backed note about applying, separate from any eligibility rule. */
const sourcedNote = z.object({
  text: z.string().min(1),
  sourceUrl: httpUrl,
  sourceQuote: z.string().min(1),
  lastVerified: isoDate,
});

/** Amounts the source publishes separately for each home type. */
const homeTypeAmounts = z
  .object({
    detached: z.number().nonnegative().nullable(),
    semi_detached: z.number().nonnegative().nullable(),
    mid_terrace: z.number().nonnegative().nullable(),
    end_terrace: z.number().nonnegative().nullable(),
    apartment: z.number().nonnegative().nullable(),
    other: z.number().nonnegative().nullable(),
  })
  .partial();

export const grantEntry = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  /**
   * grant        — money paid to the homeowner
   * scheme       — a route through the process, possibly funded differently
   * finance      — repayable support, not a grant
   * cost_only    — something you pay for (a BER assessment)
   */
  kind: z.enum(["grant", "scheme", "finance", "cost_only"]),
  amountEur: z.number().nonnegative().nullable(),
  amountType: amountType.nullable(),
  /** Set when the source gives a different figure for each home type. */
  amountByHomeType: homeTypeAmounts.nullable().optional(),
  /**
   * Set when the source publishes different caps for two routes that the
   * survey cannot tell apart, such as internal and external wall insulation.
   * The pair is [lower route, higher route], not a quote range.
   */
  amountRangeByHomeType: z.record(homeType, eurRange).nullable().optional(),
  unit: z.string().nullable(),
  /**
   * False for top-up measures: money off a job you are already doing, rather
   * than a project step of their own. Those carry no standalone cost range.
   */
  standalone: z.boolean().default(true),
  eligibility: z.object({
    ruleSetId: z.string().min(1),
    summary: z.string().min(1),
  }),
  /** Application timing, displayed separately from the eligibility verdict. */
  applicationNote: sourcedNote.nullable().optional(),
  ...provenance,
});
export type GrantEntry = z.infer<typeof grantEntry>;

export const costEntry = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  unit: z.string().nullable(),
  /** Checked installed cost endpoints before any grant, per home type. */
  costRangeEur: z.record(homeType, eurRange),
  /** One published median per home type, preferred over a stored range. */
  medianByHomeType: homeTypeAmounts.nullable().optional(),
  ...provenance,
});
export type CostEntry = z.infer<typeof costEntry>;

export const ruleType = z.enum([
  "always",
  "yearBuiltBefore",
  "yearBuiltAfter",
  "propertyUseIn",
  "berAtOrWorseThan",
  "berTargetReachable",
  "minFloorAreaM2",
  "maxFloorAreaM2",
  "wallTypeIn",
  "atticInsulationIn",
  "windowTypeIn",
  "mainHeatingFuelIn",
  "previousGrantNotReceivedSince",
  "previousGrantIn",
  "previousGrantNotReceived",
  "receivesQualifyingWelfarePayment",
  "requiresMeasure",
  "requiresAnyMeasure",
  "doesNotIncludeMeasure",
  "heatLossIndicatorAtMost",
  "fabricInsulationGood",
  "berImprovementAtLeast",
]);
export type RuleType = z.infer<typeof ruleType>;

export const eligibilityRule = z.object({
  id: z.string().min(1),
  type: ruleType,
  /** null means "threshold not verified yet" — never treated as a pass. */
  value: z.union([z.string(), z.number(), z.array(z.string())]).nullable(),
  /** Plain explanation shown to the household on the result page. */
  explanation: z.string().min(1),
  /** Internal verifier instruction. Shown in the workbench only. */
  note: z.string().min(1),
});
export type EligibilityRule = z.infer<typeof eligibilityRule>;

/**
 * Rules whose condition comes from an answer, not from a threshold in config.
 * They never need a value, so they must not be reported as pending.
 */
const ANSWER_ONLY_RULE_TYPES = new Set<RuleType>([
  "receivesQualifyingWelfarePayment",
  "fabricInsulationGood",
]);

/** True when this rule still needs a value before it can be evaluated. */
export function ruleNeedsThreshold(rule: EligibilityRule): boolean {
  return rule.type !== "always" && !ANSWER_ONLY_RULE_TYPES.has(rule.type);
}

export const eligibilityEntry = z.object({
  ruleSetId: z.string().min(1),
  grantId: z.string().min(1),
  rules: z.array(eligibilityRule).min(1),
  /** What to report when a rule depends on an answer the user was unsure about. */
  unknownAnswerBehaviour: z.enum(["eligible", "likely", "unclear", "not_eligible"]),
  ...provenance,
});
export type EligibilityEntry = z.infer<typeof eligibilityEntry>;

export const metaEntry = z.object({
  configVersion: z.string().min(1),
  lastVerified: isoDate,
  disclaimerVersion: z.string().min(1),
  retentionMonths: z.number().int().positive(),
  contactEmail: z
    .string()
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Must look like an email address")
    .nullable(),
  sources: z
    .array(
      z.object({
        label: z.string().min(1),
        url: httpUrl,
      }),
    )
    .min(1),
});
export type MetaEntry = z.infer<typeof metaEntry>;

/**
 * A routing or sequencing condition on a plan step.
 *
 * The step appears only when the named answer is one of these values.
 * `wallType` chooses the construction route; its values must agree with the
 * grant's `wallTypeIn` eligibility rule, which check:config enforces.
 * `previousGrants` is a sequencing gate for the second wall measure, not a
 * verdict. Heating-fuel fit stays absent: eligibility.json owns that fact, and
 * the engine already turns its rule into a verdict. A condition is only
 * consulted for a definite answer: "not sure" leaves the step in place.
 */
export const planCondition = z.strictObject({
  wallType: z.array(z.string().min(1)).min(1).optional(),
  previousGrants: z.array(z.string().min(1)).min(1).optional(),
});
export type PlanCondition = z.infer<typeof planCondition>;

/**
 * The difference between a wall-type route and the eligibility rule it mirrors,
 * or null when they agree (or the rule is still unverified and cannot be
 * compared). Exact agreement keeps the plan from hiding an eligible route or
 * inventing one eligibility does not allow.
 */
export function wallRouteMismatch(
  route: readonly string[],
  eligibilityValue: EligibilityRule["value"],
): string | null {
  if (eligibilityValue === null) return null;

  const allowed =
    typeof eligibilityValue === "string"
      ? [eligibilityValue]
      : Array.isArray(eligibilityValue) &&
          eligibilityValue.every((value) => typeof value === "string")
        ? eligibilityValue
        : null;

  if (!allowed) {
    return "cannot be compared because the wallTypeIn value is not a string or a list of strings";
  }

  const routeValues = new Set(route);
  const allowedValues = new Set(allowed);
  const missing = [...allowedValues].filter((value) => !routeValues.has(value));
  const extra = [...routeValues].filter((value) => !allowedValues.has(value));

  if (missing.length === 0 && extra.length === 0) return null;

  const quote = (values: string[]) => values.map((value) => `"${value}"`).join(", ");
  const problems: string[] = [];

  if (missing.length > 0) {
    problems.push(`does not route ${quote(missing)} that eligibility allows`);
  }
  if (extra.length > 0) {
    problems.push(`routes ${quote(extra)} that eligibility does not allow`);
  }

  return problems.join("; ");
}

/**
 * Plan ordering and the works-to-grants mapping.
 *
 * This file carries no provenance on purpose: it encodes structure (which step
 * follows which), not a claim about what SEAI offers, so it cannot go stale the
 * way an amount or a threshold can.
 */
export const stackingRule = z.enum(["stackable", "combined_cap"]);
export type StackingRule = z.infer<typeof stackingRule>;

/**
 * How two or more grants behave when they appear in the same project.
 *
 * `rule` is null until the relationship has been read from a source: we know
 * these grants interact, we do not know how. A verified combined_cap needs a
 * real ceiling; anything else would be a guess.
 */
export const stackingEntry = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  grantIds: z.array(z.string().min(1)).min(2),
  rule: stackingRule.nullable(),
  capEur: z.number().nonnegative().nullable(),
  /** A ceiling the source sets differently for houses and apartments. */
  capByHomeType: homeTypeAmounts.nullable().optional(),
  ...provenance,
});
export type StackingEntry = z.infer<typeof stackingEntry>;

export const stackingFile = z.array(stackingEntry);

export const planStep = z.object({
  grantId: z.string().min(1),
  order: z.number().int().positive(),
  /** Narrow this step to the answers it follows. Omitted means every house. */
  when: planCondition.optional(),
});
export type PlanStepConfig = z.infer<typeof planStep>;

export const planFile = z.object({
  /** Questionnaire work values, mapped to the grants each one covers. */
  works: z.record(z.string().min(1), z.array(z.string().min(1)).min(1)),
  /** Steps every project needs, whatever was selected. */
  alwaysInclude: z.array(z.string().min(1)),
  steps: z.array(planStep).min(1),
});
export type PlanConfig = z.infer<typeof planFile>;

export const grantsFile = z.array(grantEntry);
export const costsFile = z.array(costEntry);
export const eligibilityFile = z.array(eligibilityEntry);
