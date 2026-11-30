import { z } from "zod";

/**
 * The questionnaire answers, defined once.
 *
 * The wizard validates against this schema, the saved draft is parsed with a
 * partial form of it, and from Phase 3 the results engine reads the same type.
 * The values are the vocabulary the eligibility rules in /config are written
 * against, so renaming one here is a config change too.
 */

/** Every factual question offers this, and the engine treats it as unknown. */
export const NOT_SURE = "not_sure" as const;

/** Shown when someone presses Continue without answering. */
const REQUIRED = { error: "Pick one option." } as const;

const homeType = z.enum([
  "detached",
  "semi_detached",
  "mid_terrace",
  "end_terrace",
  "apartment",
  "other",
], REQUIRED);

const buildYear = z.enum([
  "before_1940",
  "1940_1970",
  "1971_1990",
  "1991_2005",
  "2006_2015",
  "2016_or_later",
  NOT_SURE,
], REQUIRED);

const wallType = z.enum(["cavity", "solid", "timber_frame", NOT_SURE], REQUIRED);

const atticInsulation = z.enum(["none", "some", "good", NOT_SURE], REQUIRED);

const wallInsulation = z.enum(
  ["none", "cavity", "internal", "external", NOT_SURE],
  REQUIRED,
);

// The windows grant needs the BER Advisory Report rating for both the attic
// and the walls, not just evidence that some insulation was installed.
const fabricRating = z.enum(
  ["both_good", "needs_improvement", "not_checked", NOT_SURE],
  REQUIRED,
);

const windowType = z.enum(
  ["single", "double_old", "double_modern", NOT_SURE],
  REQUIRED,
);

const heatingFuel = z.enum([
  "oil",
  "gas",
  "solid_fuel",
  "electric_storage",
  "electric_panel",
  "heat_pump",
  NOT_SURE,
], REQUIRED);

const berRating = z.enum([
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "none",
  NOT_SURE,
], REQUIRED);

const intendedWorks = z.enum([
  "attic",
  "walls",
  "windows",
  "heat_pump",
  "solar_pv",
  "solar_thermal",
  "heating_controls",
  "ventilation",
  NOT_SURE,
], REQUIRED);

const previousGrant = z.enum([
  "attic",
  "cavity_wall",
  "internal_wall",
  "external_wall",
  "heat_pump",
  "solar_pv",
  "none",
  NOT_SURE,
], REQUIRED);

const heatLossIndicator = z.enum(
  ["2_3_or_lower", "above_2_3", "not_assessed", NOT_SURE],
  REQUIRED,
);

const berImprovement = z.enum(
  ["yes", "no", "not_assessed", NOT_SURE],
  REQUIRED,
);

const propertyUse = z.enum([
  "owner_occupier",
  "landlord",
  "second_home",
  "tenant",
  NOT_SURE,
], REQUIRED);

// Each option is a payment plus the condition that makes it qualify. A bare
// "yes" could not support the Warmer Homes rule because Jobseeker's and
// Disability Allowance only count after 6 months and with a child under 7.
const welfarePayment = z.enum(
  [
    "fuel_or_family_payment",
    "jobseekers_6m_child_under_7",
    "disability_6m_child_under_7",
    "carers_living_with_cared_person",
    "none",
    NOT_SURE,
  ],
  REQUIRED,
);

export const answersSchema = z.object({
  homeType,
  buildYear,
  wallType,
  atticInsulation,
  wallInsulation,
  fabricRating,
  windowType,
  heatingFuel,
  heatLossIndicator,
  berRating,
  berImprovement,
  intendedWorks: z
    .array(intendedWorks, {
      error: "Pick at least one, or choose not sure yet",
    })
    .min(1, "Pick at least one, or choose not sure yet"),
  previousGrants: z
    .array(previousGrant, {
      error: "Pick at least one, or choose not sure",
    })
    .min(1, "Pick at least one, or choose not sure"),
  propertyUse,
  welfarePayment,
});

export type Answers = z.infer<typeof answersSchema>;
export type QuestionId = keyof Answers;

/**
 * A draft is any subset: answers are saved as they are given, not at the end.
 * The old generic electric answer could mean storage or panel heating, so it
 * resumes as "not sure". The old generic welfare yes cannot be trusted to meet
 * the 6 month and child conditions, so it resumes as "not sure" too. The old
 * no maps cleanly to none.
 */
export const draftAnswersSchema = answersSchema.partial().extend({
  heatingFuel: z.preprocess(
    (value) => (value === "electric" ? NOT_SURE : value),
    heatingFuel.optional(),
  ),
  welfarePayment: z.preprocess(
    (value) => {
      if (value === "yes") return NOT_SURE;
      if (value === "no") return "none";
      return value;
    },
    welfarePayment.optional(),
  ),
});
export type DraftAnswers = z.infer<typeof draftAnswersSchema>;

/**
 * A complete answer set, upgrading a draft saved before a question existed.
 * The fabric rating was added after the first share links and drafts, so a
 * missing value becomes "not sure" rather than making the plan unquotable.
 * The older heating and welfare answers are migrated by the draft schema.
 */
export function completeDraftAnswers(value: unknown): Answers | null {
  const draft = draftAnswersSchema.safeParse(value);
  if (!draft.success) return null;

  const completed = answersSchema.safeParse({
    ...draft.data,
    fabricRating: draft.data.fabricRating ?? NOT_SURE,
  });

  return completed.success ? completed.data : null;
}
