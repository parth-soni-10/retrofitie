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
  berImpactFile,
  costsFile,
  eligibilityFile,
  grantsFile,
  metaEntry,
  stackingFile,
  type BerImpactEntry,
  type CostEntry,
  type EligibilityEntry,
  type GrantEntry,
  type HomeType,
  type StackingEntry,
} from "../src/lib/config/schema";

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

function percentRange(low: number | null, high: number | null): string {
  if (low === null || high === null) return "**null**";
  return `${number.format(low)}% to ${number.format(high)}%`;
}

function cell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

function sourceCell(url: string | null): string {
  return url ? `<${url}>` : "**null**";
}

const grants = load("grants.json", grantsFile);
const costs = load("costs.json", costsFile);
const berImpact = load("ber-impact.json", berImpactFile);
const eligibility = load("eligibility.json", eligibilityFile);
const meta = load("meta.json", metaEntry);
const stacking = load("stacking.json", stackingFile);

const missingGrantFields = grants.reduce(
  (total, entry) =>
    total +
    (entry.amountEur === null &&
    !Object.values(entry.amountByHomeType ?? {}).some(
      (amount) => amount !== null,
    )
      ? 1
      : 0) +
    (entry.amountType === null ? 1 : 0) +
    (entry.sourceQuote === null ? 1 : 0),
  0,
);

const missingCostRanges = costs.reduce(
  (total, entry) =>
    total +
    HOME_TYPES.filter((type) => {
      const [low, high] = entry.costRangeEur[type];
      return low === null || high === null;
    }).length,
  0,
);

const missingBerEntries = berImpact.filter(
  (entry) =>
    entry.bandSteps[0] === null ||
    entry.bandSteps[1] === null ||
    entry.annualSavingPercent[0] === null ||
    entry.annualSavingPercent[1] === null,
).length;

const missingThresholds = eligibility.reduce(
  (total, entry) =>
    total +
    entry.rules.filter((rule) => rule.type !== "always" && rule.value === null)
      .length,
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
  ber: berImpact.filter((entry) => entry.status === "NEEDS_VERIFICATION").length,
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
for (const entry of berImpact) addSource(entry.sourceUrl, `ber:${entry.id}`);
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
  `| \`costs.json\` | ${costs.length} | ${unverified.costs} | ${missingCostRanges} of ${costs.length * HOME_TYPES.length} ranges |`,
  `| \`ber-impact.json\` | ${berImpact.length} | ${unverified.ber} | ${missingBerEntries} of ${berImpact.length} entries |`,
  `| \`eligibility.json\` | ${eligibility.length} | ${unverified.eligibility} | ${missingThresholds} thresholds |`,
  `| \`stacking.json\` | ${stacking.length} | ${unverified.stacking} | ${missingStackingFields} fields |`,
  `| \`meta.json\` | 1 | n/a | ${meta.contactEmail === null ? "contactEmail null" : "contactEmail set"} |`,
  "",
  "## 1. Grants, schemes, finance and costs",
  "",
  "A verified entry needs `amountEur`, `amountType`, `unit`, `sourceUrl`,",
  "`sourceQuote` and a `lastVerified` date. A `cost_only` entry still needs a real",
  "amount; it is a price, not a grant. A `scheme` or `finance` entry needs the",
  "mechanism in `amountType` and `unit`, not a fake per-home figure.",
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
  "## 2. Cost ranges, before grant, in euro",
  "",
  `${costs.length} measures across ${HOME_TYPES.length} home types. A range is usable`,
  "only when both ends are real numbers.",
  "",
  `| id | ${HOME_TYPES.map((type) => HOME_LABELS[type]).join(" | ")} | source |`,
  `|----|${HOME_TYPES.map(() => "------").join("|")}|--------|`,
);

costs.forEach((entry: CostEntry) => {
  const cells = HOME_TYPES.map((type) => {
    const [low, high] = entry.costRangeEur[type];
    return range(low, high);
  });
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
    const done = rule.type === "always" || rule.value !== null;
    const current =
      rule.type === "always"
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

push(
  "## 4. BER and bill heuristics",
  "",
  "These are the only invented numbers the product shows. Each range needs a",
  "comment explaining how it was reached, and a decision that it is hand-tuned",
  "rather than derived from a rule table.",
  "",
  "| id | BER bands | Annual bill saving | quote | source |",
  "|----|-----------|--------------------|-------|--------|",
);

berImpact.forEach((entry: BerImpactEntry) => {
  push(
    `| \`${entry.id}\` | ${range(entry.bandSteps[0], entry.bandSteps[1])} | ${percentRange(entry.annualSavingPercent[0], entry.annualSavingPercent[1])} | ${entry.sourceQuote ? "yes" : "**no**"} | ${sourceCell(entry.sourceUrl)} |`,
  );
});

push("", "## 5. Stacking", "");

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
  "## 6. Meta and legal",
  "",
  `- [${meta.contactEmail === null ? " " : "x"}] \`contactEmail\`: ${meta.contactEmail ?? "**null**"}. Required before launch.`,
  `- [ ] \`retentionMonths\`: ${meta.retentionMonths}. Confirm it, then make the Supabase deletion job match.`,
  `- [ ] \`disclaimerVersion\`: \`${meta.disclaimerVersion}\`. Bump after legal review.`,
  `- [ ] \`lastVerified\`: \`${meta.lastVerified}\`. Update in the same pass as the data.`,
  "",
  "## 7. Source pages",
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
  "## 8. Definition of done",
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
    `${berImpact.length} BER entries, ${eligibility.length} rule sets, ` +
    `${stacking.length} stacking rules.`,
);
console.log(
  `Open: ${missingGrantFields} grant fields, ${missingCostRanges} cost ranges, ` +
    `${missingBerEntries} BER entries, ${missingThresholds} thresholds, ` +
    `${missingStackingFields} stacking fields.`,
);
