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

const windowType = z.enum(
  ["single", "double_old", "double_modern", NOT_SURE],
  REQUIRED,
);

const heatingFuel = z.enum([
  "oil",
  "gas",
  "solid_fuel",
  "electric",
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

const yesNoUnsure = z.enum(["yes", "no", NOT_SURE], REQUIRED);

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

const propertyUse = z.enum([
  "owner_occupier",
  "landlord",
  "second_home",
  "tenant",
  NOT_SURE,
], REQUIRED);

export const answersSchema = z.object({
  homeType,
  buildYear,
  wallType,
  atticInsulation,
  windowType,
  heatingFuel,
  heatLossIndicator,
  berRating,
  hasSolarPv: yesNoUnsure,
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
  welfarePayment: yesNoUnsure,
});

export type Answers = z.infer<typeof answersSchema>;
export type QuestionId = keyof Answers;

/** A draft is any subset: answers are saved as they are given, not at the end. */
export const draftAnswersSchema = answersSchema.partial();
export type DraftAnswers = z.infer<typeof draftAnswersSchema>;
