"use server";

import { buildResult } from "@/lib/engine";
import { config } from "@/lib/config";
import { createLead, LeadStorageError } from "@/lib/leads/store";
import { notifyNewLead } from "@/lib/leads/notify";
import {
  QUOTE_CONSENT_TEXT,
  quoteContactSchema,
  type QuoteFormState,
} from "@/lib/leads/schema";
import { buildLeadSnapshot } from "@/lib/leads/snapshot";
import { answersSchema } from "@/lib/questionnaire/schema";

export async function submitQuote(
  _previous: QuoteFormState,
  formData: FormData,
): Promise<QuoteFormState> {
  // A bot that fills the hidden field gets the same response as a person, so
  // it cannot use this action to learn whether its submission was stored.
  if (String(formData.get("website") ?? "").trim()) {
    return {
      status: "success",
      message: "Request received. We will be in touch.",
    };
  }

  const contact = quoteContactSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    county: formData.get("county") ?? "",
    consent: formData.get("consent") === "on",
  });

  if (!contact.success) {
    return {
      status: "error",
      message: "Check the highlighted details and try again.",
      fieldErrors: contact.error.flatten().fieldErrors,
    };
  }

  let rawAnswers: unknown;
  try {
    rawAnswers = JSON.parse(String(formData.get("answers") ?? ""));
  } catch {
    return {
      status: "error",
      message: "Your answers could not be read. Start the check again.",
    };
  }

  const parsedAnswers = answersSchema.safeParse(rawAnswers);
  if (!parsedAnswers.success) {
    return {
      status: "error",
      message: "Your answers are incomplete. Start the check again.",
    };
  }

  const answers = parsedAnswers.data;
  const result = buildResult(answers, config);

  if (result.plan.length === 0) {
    return {
      status: "error",
      message: "There is no plan step to quote yet. Change an answer first.",
    };
  }

  const snapshot = buildLeadSnapshot(answers);
  const lead = {
    name: contact.data.name,
    email: contact.data.email,
    phone: contact.data.phone?.trim() || null,
    county: contact.data.county,
    answers,
    plan: snapshot,
    configVersion: snapshot.configVersion,
    consentText: QUOTE_CONSENT_TEXT,
    source: "result",
  };

  try {
    await createLead(lead);
  } catch (error) {
    console.error(
      "Could not store quote request",
      error instanceof LeadStorageError ? error.message : "unknown error",
    );

    return {
      status: "error",
      message:
        "We could not save your request. Please try again in a moment.",
    };
  }

  // A missing or failed notification must not make the household think their
  // request vanished: the lead is stored and visible in /admin.
  const notification = await notifyNewLead(lead);
  if (notification === "failed") {
    console.error("Quote request stored but notification was not sent");
  }

  return {
    status: "success",
    message: `Request received. We will contact you at ${contact.data.email}.`,
  };
}
