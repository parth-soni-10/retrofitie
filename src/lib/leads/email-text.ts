import { questions } from "@/lib/questionnaire/questions";
import type { LeadInput } from "./types";

function displayCounty(county: string): string {
  return county.charAt(0).toUpperCase() + county.slice(1);
}

const VERDICT_TEXT: Record<string, string> = {
  eligible: "meets the rules",
  likely: "likely to qualify",
  unclear: "unclear",
  not_eligible: "not eligible",
};

export function leadEmailSubject(lead: Pick<LeadInput, "county">): string {
  return `New quote request: ${displayCounty(lead.county)}`;
}

function selectedWorks(lead: LeadInput): string {
  const workQuestion = questions.find((question) => question.id === "intendedWorks");
  const selected = lead.answers.intendedWorks ?? [];

  if (selected.length === 0) return "Not selected";
  if (!workQuestion) return selected.join(", ");

  return selected
    .map((value) => {
      const option = workQuestion.options.find((item) => item.value === value);
      return option?.label ?? value;
    })
    .join(", ");
}

export function leadEmailText(lead: LeadInput): string {
  const contact = [
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone ?? "Not given"}`,
    `County: ${displayCounty(lead.county)}`,
  ].join("\n");

  const plan =
    lead.plan.plan.length === 0
      ? "No plan steps."
      : lead.plan.plan
          .map(
            (step, index) =>
              `${String(index + 1).padStart(2, "0")}. ${step.name} (${VERDICT_TEXT[step.verdict] ?? step.verdict})`,
          )
          .join("\n");

  return [
    "A household has asked for quotes through RetrofitIE.",
    "",
    contact,
    "",
    `Works selected: ${selectedWorks(lead)}`,
    "",
    "Plan at the time of the request:",
    plan,
    "",
    `Consent: ${lead.consentText}`,
    "",
    "Open the admin inbox to review and route the request.",
  ].join("\n");
}
