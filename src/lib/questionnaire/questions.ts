import { NOT_SURE, type QuestionId } from "./schema";

/**
 * The questionnaire as data.
 *
 * Screens, wording and the "why we ask" notes live here so the wizard component
 * is navigation and validation only. The order is the order of the survey:
 * what the house is, what it is made of, how it is heated, what you want, who
 * lives there.
 */

export type Option = {
  value: string;
  label: string;
  /** Shown under the label. On "not sure" this is the conservative default. */
  note?: string;
};

export type Question = {
  id: QuestionId;
  prompt: string;
  hint?: string;
  /** One short paragraph, opened by the "why we ask" disclosure. */
  why: string;
  options: readonly Option[];
  /** Checkboxes instead of radios: the answer is a list. */
  multiple?: boolean;
};

export type Step = {
  id: string;
  title: string;
  questions: readonly Question[];
};

const homeTypeQuestion: Question = {
  id: "homeType",
  prompt: "What kind of house is it?",
  hint: "Typical costs differ by house type, mostly because of how much external wall a house has.",
  why: "A detached bungalow has far more wall and roof to treat than a mid-terrace. Without this the cost range would be a guess.",
  options: [
    { value: "detached", label: "Detached" },
    { value: "semi_detached", label: "Semi-detached" },
    { value: "mid_terrace", label: "Mid-terrace" },
    { value: "end_terrace", label: "End of terrace" },
    { value: "apartment", label: "Apartment or duplex" },
    {
      value: "other",
      label: "Something else",
      note: "SEAI does not publish a cost for this type, so the planner will not invent one.",
    },
  ],
};

const buildYearQuestion: Question = {
  id: "buildYear",
  prompt: "Roughly when was it built?",
  hint: "A decade is enough. The exact year is not on most deeds anyway.",
  why: "Almost every SEAI grant has a construction cut-off, and the cut-off is different for each scheme.",
  options: [
    { value: "before_1940", label: "Before 1940" },
    { value: "1940_1970", label: "1940 to 1970" },
    { value: "1971_1990", label: "1971 to 1990" },
    { value: "1991_2005", label: "1991 to 2005" },
    { value: "2006_2015", label: "2006 to 2015" },
    { value: "2016_or_later", label: "2016 or later" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "Grants that depend on the build year are marked unclear, never likely.",
    },
  ],
};

const wallTypeQuestion: Question = {
  id: "wallType",
  prompt: "What are the external walls made of?",
  hint: "A cavity wall is two layers with a gap. A solid wall is a single layer, common in older houses.",
  why: "Cavity and solid walls need completely different insulation, at very different prices.",
  options: [
    { value: "cavity", label: "Cavity, hollow block" },
    { value: "solid", label: "Solid, one layer" },
    { value: "timber_frame", label: "Timber frame" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "We assume solid walls, the more expensive case, so the cost is not understated.",
    },
  ],
};

const atticQuestion: Question = {
  id: "atticInsulation",
  prompt: "How much insulation is in the attic?",
  hint: "If you can see the ceiling joists, there is probably not enough.",
  why: "The attic is usually the cheapest place to stop heat, and the grant depends on what is already there.",
  options: [
    { value: "none", label: "None that I know of" },
    { value: "some", label: "Some, but thin" },
    { value: "good", label: "Well insulated" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "We assume little or no insulation, so the saving is not overstated.",
    },
  ],
};

const wallInsulationQuestion: Question = {
  id: "wallInsulation",
  prompt: "Have the walls been insulated before?",
  hint: "Cavity fill, internal dry lining or an external wrap all count. Include work done by a previous owner.",
  why: "Wall insulation is a major fabric upgrade, and the plan uses this answer to avoid recommending work that is already done.",
  options: [
    { value: "none", label: "No wall insulation" },
    { value: "cavity", label: "Cavity wall insulation" },
    { value: "internal", label: "Internal wall insulation" },
    { value: "external", label: "External wall insulation" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "The plan will not assume the walls are insulated.",
    },
  ],
};

const fabricRatingQuestion: Question = {
  id: "fabricRating",
  prompt:
    "What does your BER Advisory Report say about the attic and wall insulation?",
  hint: "The windows grant needs both the attic and walls rated Good or Very Good. The rating is on the advisory report that comes with a BER, not just whether insulation was installed.",
  why: "SEAI accepts a Good or Very Good rating for both, or a previous attic and wall insulation grant, or a heat loss indicator of 2.3 or lower.",
  options: [
    { value: "both_good", label: "Both are Good or Very Good" },
    { value: "needs_improvement", label: "One or both need improvement" },
    {
      value: "not_checked",
      label: "I have not checked the advisory report",
    },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "The windows grant is marked unclear, not likely.",
    },
  ],
};

const windowQuestion: Question = {
  id: "windowType",
  prompt: "What kind of windows are in most of the house?",
  hint: "Modern double glazing has a wide gap between the panes and a warm edge spacer.",
  why: "Replacing good windows rarely pays back, so this decides whether windows earn a line in your plan.",
  options: [
    { value: "single", label: "Single glazed" },
    { value: "double_old", label: "Double glazed, older" },
    { value: "double_modern", label: "Double glazed, modern" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "Replacement stays optional and out of the main plan.",
    },
  ],
};

const heatingQuestion: Question = {
  id: "heatingFuel",
  prompt: "What heats the house now?",
  hint: "The main source, not every appliance. Electric storage heating is different from panel heaters.",
  why: "Boiler scrappage only applies when an oil, gas or solid fuel boiler, or an electric storage system, is replaced by a heat pump. Panel heaters do not qualify.",
  options: [
    { value: "oil", label: "Oil" },
    { value: "gas", label: "Gas" },
    { value: "solid_fuel", label: "Solid fuel, coal or wood" },
    { value: "electric_storage", label: "Electric storage heating" },
    { value: "electric_panel", label: "Electric panel or other electric heating" },
    { value: "heat_pump", label: "A heat pump" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "Boiler scrappage is marked unclear rather than assumed.",
    },
  ],
};

const heatLossQuestion: Question = {
  id: "heatLossIndicator",
  prompt: "Has your home had a heat loss assessment?",
  hint: "A BER or technical assessment gives a Heat Loss Indicator. SEAI looks for 2.3 or lower for a heat pump grant, unless the home was built from 2007 onwards.",
  why: "A heat pump works best in a well-insulated home. SEAI checks the heat loss before it pays a heat pump grant.",
  options: [
    { value: "2_3_or_lower", label: "Yes, 2.3 or lower" },
    { value: "above_2_3", label: "Yes, above 2.3" },
    { value: "not_assessed", label: "No assessment yet" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "The heat pump grant is marked unclear rather than likely.",
    },
  ],
};

const berQuestion: Question = {
  id: "berRating",
  prompt: "Do you know the BER?",
  hint: "It is on the BER certificate, usually near the boiler or the fuse board. The scale runs from A to G.",
  why: "Several grants depend on the current rating, and it is the baseline the plan is measured against.",
  options: [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
    { value: "c", label: "C" },
    { value: "d", label: "D" },
    { value: "e", label: "E" },
    { value: "f", label: "F" },
    { value: "g", label: "G" },
    {
      value: "none",
      label: "There is no BER yet",
      note: "An assessment is a cost, not a grant, and it stays in your total.",
    },
    {
      value: NOT_SURE,
      label: "I am not sure of the rating",
      note: "The improvement is shown as a range and rating dependent grants are marked unclear.",
    },
  ],
};

const berImprovementQuestion: Question = {
  id: "berImprovement",
  prompt: "Would the work improve the BER by at least 20%?",
  hint: "A BER assessor or One Stop Shop can confirm this from a home energy assessment.",
  why: "The low-cost home energy upgrade loan requires at least a 20% improvement in the home's current BER.",
  options: [
    { value: "yes", label: "Yes, an assessment confirmed it" },
    { value: "no", label: "No, it would improve by less" },
    { value: "not_assessed", label: "Not assessed yet" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "The loan is marked unclear rather than likely.",
    },
  ],
};

const worksQuestion: Question = {
  id: "intendedWorks",
  multiple: true,
  prompt: "What are you thinking of doing?",
  hint: "Pick everything you are considering. We will tell you if the order is wrong.",
  why: "The plan is ordered by building physics, not by what you ticked, but this decides where it starts.",
  options: [
    { value: "attic", label: "Attic insulation" },
    { value: "walls", label: "Wall insulation" },
    { value: "windows", label: "Windows and doors" },
    { value: "heat_pump", label: "A heat pump" },
    { value: "solar_pv", label: "Solar PV" },
    { value: "solar_thermal", label: "Solar thermal" },
    { value: "heating_controls", label: "Heating controls" },
    { value: "ventilation", label: "Ventilation" },
    {
      value: NOT_SURE,
      label: "Not sure yet",
      note: "We start from the fabric and work outwards, which is the safe order.",
    },
  ],
};

const grantsQuestion: Question = {
  id: "previousGrants",
  multiple: true,
  prompt: "Have you had any of these SEAI grants before?",
  hint: "Select every one you know about, including grants claimed by a previous owner.",
  why: "Some measures cannot be grant aided twice, and the second wall measure depends on which wall grant came before.",
  options: [
    { value: "attic", label: "Attic insulation grant" },
    { value: "cavity_wall", label: "Cavity wall insulation grant" },
    { value: "internal_wall", label: "Internal wall insulation grant" },
    { value: "external_wall", label: "External wall insulation grant" },
    { value: "heat_pump", label: "Heat pump grant" },
    { value: "solar_pv", label: "Solar PV grant" },
    { value: "none", label: "No, none" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "Grants that depend on what was claimed before are marked unclear.",
    },
  ],
};

const propertyUseQuestion: Question = {
  id: "propertyUse",
  prompt: "Who lives in the house?",
  why: "Owner occupied homes qualify for more schemes than rentals or second homes.",
  options: [
    { value: "owner_occupier", label: "I own it and live there" },
    { value: "landlord", label: "I own it and rent it out" },
    { value: "tenant", label: "I rent it and live there" },
    { value: "second_home", label: "It is a second home" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "Owner only schemes are marked unclear.",
    },
  ],
};

const welfareQuestion: Question = {
  id: "welfarePayment",
  prompt: "Do you get a qualifying social welfare payment?",
  hint: "Jobseeker's Allowance and Disability Allowance only count after 6 months and with a child under 7. Carer's Allowance requires living with the person you care for. If more than one applies, pick any that fits.",
  why: "The Warmer Homes Scheme is free for households that meet one of these payment conditions, and it changes which route we point you towards. The answer is not attached to your name.",
  options: [
    {
      value: "fuel_or_family_payment",
      label:
        "Yes, Fuel Allowance, Working Family Payment, One-Parent Family Payment or Domiciliary Care Allowance",
    },
    {
      value: "jobseekers_6m_child_under_7",
      label:
        "Yes, Jobseeker's Allowance for over 6 months, with a child under 7",
    },
    {
      value: "disability_6m_child_under_7",
      label:
        "Yes, Disability Allowance for over 6 months, with a child under 7",
    },
    {
      value: "carers_living_with_cared_person",
      label:
        "Yes, Carer's Allowance while living with the person I care for",
    },
    { value: "none", label: "No, none of these apply" },
    {
      value: NOT_SURE,
      label: "I am not sure",
      note: "The Warmer Homes Scheme is marked unclear, not ruled out.",
    },
  ],
};

export const steps: readonly Step[] = [
  {
    id: "house",
    title: "The house",
    questions: [homeTypeQuestion, buildYearQuestion],
  },
  {
    id: "fabric",
    title: "Walls and roof",
    questions: [
      wallTypeQuestion,
      atticQuestion,
      wallInsulationQuestion,
      fabricRatingQuestion,
      windowQuestion,
    ],
  },
  {
    id: "heat",
    title: "Heat and BER",
    questions: [
      heatingQuestion,
      heatLossQuestion,
      berQuestion,
      berImprovementQuestion,
    ],
  },
  {
    id: "plans",
    title: "Your plans",
    questions: [worksQuestion, grantsQuestion],
  },
  {
    id: "you",
    title: "You",
    questions: [propertyUseQuestion, welfareQuestion],
  },
];

/** Flat list in survey order, for numbering and for engine work later. */
export const questions: readonly Question[] = steps.flatMap(
  (step) => step.questions,
);

export function questionNumber(id: QuestionId): number {
  return questions.findIndex((question) => question.id === id) + 1;
}

function optionLabel(question: Question, value: string): string {
  return (
    question.options.find((option) => option.value === value)?.label ?? value
  );
}

/** Reads back an answer for the review screen, whatever its shape. */
export function formatAnswer(question: Question, value: unknown): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return "Not answered";
    return value
      .map((item) => optionLabel(question, String(item)))
      .join(", ");
  }

  if (typeof value !== "string" || value.length === 0) return "Not answered";
  return optionLabel(question, value);
}

/** True when an answer, or any part of a multi-select, is "not sure". */
export function isUnsure(value: unknown): boolean {
  return Array.isArray(value)
    ? value.includes(NOT_SURE)
    : value === NOT_SURE;
}
