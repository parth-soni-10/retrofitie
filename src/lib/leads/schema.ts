import { z } from "zod";
import { COUNTIES } from "./counties";

/**
 * The consent wording is stored with every lead. It has to describe what is
 * shared and with whom, not just say "I agree". A solicitor should still review
 * the final sentence before launch.
 */
export const QUOTE_CONSENT_TEXT =
  "I agree that RetrofitIE may share my name and contact details, the answers about my home, and this plan with up to three local contractors so they can contact me about a quote.";

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const quoteContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(120, "Keep your name under 120 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Keep your email under 254 characters.")
    .regex(emailPattern, "Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(40, "Keep your phone number under 40 characters.")
    .optional(),
  county: z.enum(COUNTIES, { error: "Choose your county." }),
  consent: z.boolean().refine((value) => value, {
    message: "Confirm that we may share your details before sending.",
  }),
});

export type QuoteContact = z.infer<typeof quoteContactSchema>;

export type QuoteFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const INITIAL_QUOTE_STATE: QuoteFormState = { status: "idle" };

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "quoted",
  "won",
  "lost",
  "archived",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leadStatusSchema = z.enum(LEAD_STATUSES);

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
  archived: "Archived",
};
