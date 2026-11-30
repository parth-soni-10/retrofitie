/**
 * Verification worksheet.
 *
 * Turns every null in /config into a checklist with the source page beside it.
 * The config is the only input: this file is generated, never hand-edited.
 *
 *   npm run verify:worksheet
 *
 * It does not verify anything and never changes a status. A human opens the
 * source, records the quote and the date, then flips the entry by hand.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ZodType } from "zod";
import {
  costsFile,
  eligibilityFile,
  grantsFile,
  metaEntry,
  stackingFile,
  type CostEntry,
  type EligibilityEntry,
  type GrantEntry,
  type HomeType,
  type StackingEntry,
} from "../src/lib/config/schema";
import { NO_VALUE_RULE_TYPES } from "../src/lib/verify/values";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configDir = path.join(root, "config");
const outputPath = path.join(root, "VERIFY_WORKSHEET.md");

const HOME_TYPES: readonly HomeType[] = [
  "detached",
  "semi_detached",
  "mid_terrace",
  "end_terrace",
  "apartment",
  "other",
];

const HOME_LABELS: Record<HomeType, string> = {
  detached: "Detached",
  semi_detached: "Semi-detached",
  mid_terrace: "Mid-terrace",
  end_terrace: "End-terrace",
  apartment: "Apartment",
  other: "Other",
};

const number = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 0 });

function load<T>(file: string, schema: ZodType<T>): T {
  return schema.parse(JSON.parse(readFileSync(path.join(configDir, file), "utf8")));
}

function money(value: number | null): string {
  return value === null ? "**null**" : `€${number.format(value)}`;
}

function range(low: number | null, high: number | null): string {
  if (low === null || high === null) return "**null**";
  return `${number.format(low)} to ${number.format(high)}`;
}

/** The checked figure as a median or a range, or null when neither is complete. */
function costFigure(entry: CostEntry, type: HomeType): string | null {
  const median = entry.medianByHomeType?.[type];
  if (median !== null && median !== undefined) {
    return `median ${number.format(median)}`;
  }

  const [low, high] = entry.costRangeEur[type];
  return low !== null && high !== null ? range(low, high) : null;
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

function sourceCell(url: string | null): string {
  return url ? `<${url}>` : "**null**";
}

const grants = load("grants.json", grantsFile);
const costs = load("costs.json", costsFile);
const eligibility = load("eligibility.json", eligibilityFile);
const meta = load("meta.json", metaEntry);
const stacking = load("stacking.json", stackingFile);

const missingGrantFields = grants.reduce((total, entry) => {
  if (entry.kind !== "grant" && entry.kind !== "finance") {
    return total + (entry.sourceQuote === null ? 1 : 0);
  }

  const hasAmount =
    entry.amountEur !== null ||
    Object.values(entry.amountRangeByHomeType ?? {}).some(
      ([low, high]) => low !== null && high !== null,
    ) ||
    Object.values(entry.amountByHomeType ?? {}).some(
      (amount) => amount !== null,
    );

  return (
    total +
    (hasAmount ? 0 : 1) +
    (entry.amountType === null ? 1 : 0) +
    (entry.sourceQuote === null ? 1 : 0)
  );
}, 0);

const missingCostFigures = costs.reduce(
  (total, entry) =>
    total +
    HOME_TYPES.filter(
      (type) => type !== "other" && costFigure(entry, type) === null,
    ).length,
  0,
);

const missingThresholds = eligibility.reduce(
  (total, entry) =>
    total +
    entry.rules.filter(
      (rule) =>
        rule.type !== "always" &&
        !NO_VALUE_RULE_TYPES.has(rule.type) &&
        rule.value === null,
    ).length,
  0,
);

const missingStackingFields = stacking.reduce(
  (total, entry) =>
    total + (entry.rule === null ? 1 : 0) + (entry.sourceQuote === null ? 1 : 0),
  0,
);

const unverified = {
  grants: grants.filter((entry) => entry.status === "NEEDS_VERIFICATION").length,
  costs: costs.filter((entry) => entry.status === "NEEDS_VERIFICATION").length,
  eligibility: eligibility.filter((entry) => entry.status === "NEEDS_VERIFICATION")
    .length,
  stacking: stacking.filter((entry) => entry.status === "NEEDS_VERIFICATION")
    .length,
};

type SourceUse = { url: string; labels: Set<string> };

const sources = new Map<string, SourceUse>();

function addSource(url: string | null, label: string) {
  if (!url) return;
  const use = sources.get(url) ?? { url, labels: new Set<string>() };
  use.labels.add(label);
  sources.set(url, use);
}

for (const entry of grants) addSource(entry.sourceUrl, `grant:${entry.id}`);
for (const entry of costs) addSource(entry.sourceUrl, `cost:${entry.id}`);
for (const entry of eligibility) {
  addSource(entry.sourceUrl, `eligibility:${entry.ruleSetId}`);
}
for (const entry of stacking) addSource(entry.sourceUrl, `stacking:${entry.id}`);
for (const source of meta.sources) addSource(source.url, `meta:${source.label}`);

const lines: string[] = [];
const push = (...values: string[]) => lines.push(...values);

push(
  "# Verification worksheet",
  "",
  "Generated from `/config` by `npm run verify:worksheet`. Regenerate it after",
  "every config edit instead of editing it by hand.",
  "",
  "Nothing here changes a status. To verify one entry: open its source, copy the",
  "sentence that contains the figure into `sourceQuote`, set `lastVerified` to the",
  "day you read it, then change `status` to `VERIFIED`. Run `npm run check:config`",
  "afterwards.",
  "",
  "## Summary",
  "",
  "| File | Entries | Still unverified | Open values |",
  "|------|---------|------------------|-------------|",
  `| \`grants.json\` | ${grants.length} | ${unverified.grants} | ${missingGrantFields} fields (amount, type, quote) |`,
  `| \`costs.json\` | ${costs.length} | ${unverified.costs} | ${missingCostFigures} of ${costs.length * (HOME_TYPES.length - 1)} figures |`,
  `| \`eligibility.json\` | ${eligibility.length} | ${unverified.eligibility} | ${missingThresholds} thresholds |`,
  `| \`stacking.json\` | ${stacking.length} | ${unverified.stacking} | ${missingStackingFields} fields |`,
  `| \`meta.json\` | 1 | n/a | ${meta.contactEmail === null ? "contactEmail null" : "contactEmail set"} |`,
  "",
  "## 1. Grants, schemes, finance and costs",
  "",
  "A verified grant or finance entry needs a checked amount in `amountEur`,",
  "`amountByHomeType` or `amountRangeByHomeType`, plus `amountType`, `unit`,",
  "`sourceUrl`, `sourceQuote` and a `lastVerified` date. A `cost_only` entry is",
  "a price, not a grant. A `scheme` may have no single amount.",
  "",
  "| # | id | kind | amount | type | unit | quote | source |",
  "|---|----|------|--------|------|------|-------|--------|",
);

grants.forEach((entry: GrantEntry, index) => {
  push(
    `| ${index + 1} | \`${entry.id}\` | ${entry.kind} | ${money(entry.amountEur)} | ${entry.amountType ?? "**null**"} | ${cell(entry.unit ?? "**null**")} | ${entry.sourceQuote ? "yes" : "**no**"} | ${sourceCell(entry.sourceUrl)} |`,
  );
});

push(
  "",
  "## 2. Installed costs, before grant, in euro",
  "",
  `${costs.length} measures across ${HOME_TYPES.length} home types. A figure is`,
  "usable when a median is published or both ends of a range are real numbers.",
  "",
  `| id | ${HOME_TYPES.map((type) => HOME_LABELS[type]).join(" | ")} | source |`,
  `|----|${HOME_TYPES.map(() => "------").join("|")}|--------|`,
);

costs.forEach((entry: CostEntry) => {
  const cells = HOME_TYPES.map(
    (type) => costFigure(entry, type) ?? "**null**",
  );
  push(
    `| \`${entry.id}\` | ${cells.join(" | ")} | ${sourceCell(entry.sourceUrl)} |`,
  );
});

push(
  "",
  "## 3. Eligibility rules",
  "",
  "A null threshold is never treated as a pass. The note is the instruction for",
  "the person verifying the entry, not copy for the site.",
  "",
);

eligibility.forEach((entry: EligibilityEntry) => {
  push(
    `### \`${entry.ruleSetId}\` (grant \`${entry.grantId}\`)`,
    "",
    `Status: ${entry.status}. Source: ${sourceCell(entry.sourceUrl)}.`,
    "",
  );

  for (const rule of entry.rules) {
    const needsValue =
      rule.type !== "always" && !NO_VALUE_RULE_TYPES.has(rule.type);
    const done = !needsValue || rule.value !== null;
    const current = !needsValue
      ? "not needed"
      : rule.value === null
        ? "**null**"
        : typeof rule.value === "string"
          ? `\`${rule.value}\``
          : JSON.stringify(rule.value);

    push(
      `- [${done ? "x" : " "}] \`${rule.id}\` (\`${rule.type}\`): ${cell(rule.note)} Current value: ${current}.`,
    );
  }

  push("");
});

push("## 4. Stacking", "");

stacking.forEach((entry: StackingEntry) => {
  push(
    `### \`${entry.id}\``,
    "",
    `Grants: ${entry.grantIds.map((id) => `\`${id}\``).join(" and ")}.`,
    "",
    `- [${entry.rule === null ? " " : "x"}] Rule: ${entry.rule ?? "**null**"} (set \`stackable\` or \`combined_cap\`).`,
    `- [${entry.capEur === null ? " " : "x"}] Cap: ${money(entry.capEur)} (only for \`combined_cap\`).`,
    `- [${entry.sourceQuote === null ? " " : "x"}] Source quote: ${entry.sourceQuote ?? "**null**"}.`,
    `- Source: ${sourceCell(entry.sourceUrl)}.`,
    "",
  );
});

push(
  "## 5. Meta and legal",
  "",
  `- [${meta.contactEmail === null ? " " : "x"}] \`contactEmail\`: ${meta.contactEmail ?? "**null**"}. Required before launch.`,
  `- [ ] \`retentionMonths\`: ${meta.retentionMonths}. Confirm it, then make the Supabase deletion job match.`,
  `- [ ] \`disclaimerVersion\`: \`${meta.disclaimerVersion}\`. Bump after legal review.`,
  `- [ ] \`lastVerified\`: \`${meta.lastVerified}\`. Update in the same pass as the data.`,
  "",
  "## 6. Source pages",
  "",
  "One visit per page rather than one per entry. Counts show how much depends on",
  "the page.",
  "",
  "| Source | Entries |",
  "|--------|---------|",
);

[...sources.values()]
  .sort((a, b) => b.labels.size - a.labels.size || a.url.localeCompare(b.url))
  .forEach((use) => {
    push(`| <${use.url}> | ${use.labels.size} |`);
  });

push(
  "",
  "## 7. Definition of done",
  "",
  "- [ ] `npm run check:config` reports no unverified entries.",
  "- [ ] `npm run check:config:strict` exits 0.",
  "- [ ] `npm run build:strict` succeeds.",
  "- [ ] Every legal page has had solicitor review and `disclaimerVersion` is bumped.",
  "- [ ] The Supabase deletion job matches `retentionMonths` and has been tested.",
  "",
);

writeFileSync(outputPath, `${lines.join("\n")}`, "utf8");

console.log(
  `Wrote ${path.relative(root, outputPath)}: ` +
    `${grants.length} grants, ${costs.length} cost entries, ` +
    `${eligibility.length} rule sets, ` +
    `${stacking.length} stacking rules.`,
);
console.log(
  `Open: ${missingGrantFields} grant fields, ${missingCostFigures} cost figures, ` +
    `${missingThresholds} thresholds, ` +
    `${missingStackingFields} stacking fields.`,
);
