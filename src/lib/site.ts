/**
 * One place to change the product name and the words we are obliged to show.
 */

export const SITE = {
  /** Change this and the whole app follows. */
  name: "RetrofitIE",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  title: "RetrofitIE — Irish retrofit grants, costs and a plan",
  description:
    "Answer a dozen questions about your home and see which SEAI grants you may qualify for, what the work could cost after grants, and the order to do it in.",
} as const;

/**
 * Required on every page that shows a figure. Do not reword without checking
 * the disclaimer version in config/meta.json.
 */
export const DISCLAIMER =
  "Estimates only. Grant amounts and eligibility are set by SEAI and can change. Always confirm with SEAI and a registered contractor.";
