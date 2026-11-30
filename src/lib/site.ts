/**
 * One place to change the product name and the words we are obliged to show.
 */

const configuredUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const SITE = {
  /** Change this and the whole app follows. */
  name: "RetrofitIE",
  url: configuredUrl.replace(/\/+$/, ""),
  title: "RetrofitIE - Irish retrofit grants, costs and a plan",
  description:
    "Answer a dozen questions about your home and see which SEAI grants you may qualify for, what the work could cost after grants, and the order to do it in.",
} as const;

/** Stable JSON-LD id for the site node emitted by the root layout. */
export const WEBSITE_ID = `${SITE.url}/#website`;

/** Absolute URL for canonicals, the sitemap and structured data. */
export function absoluteUrl(path = "/"): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Required on every page that shows a figure. Do not reword without checking
 * the disclaimer version in config/meta.json.
 */
export const DISCLAIMER =
  "Estimates only. Grant amounts and eligibility are set by SEAI and can change. Always confirm with SEAI and a contractor.";
