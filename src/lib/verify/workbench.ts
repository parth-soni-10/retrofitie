import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ZodType } from "zod";
import {
  amountType,
  berImpactFile,
  costsFile,
  eligibilityFile,
  grantsFile,
  homeType,
  type BerImpactEntry,
  type CostEntry,
  type EligibilityEntry,
  type GrantEntry,
} from "@/lib/config/schema";
import {
  assertRange,
  coerceRuleValue,
  NO_VALUE_RULE_TYPES,
  parseAmount,
  parsePercent,
  rulesComplete,
  formatJson,
} from "./values";
import {
  appendChange,
  diffValues,
  readChangelog,
  type ChangeLogEntry,
} from "./changelog";

const CONFIG_DIR = path.join(process.cwd(), "config");

export const HOME_TYPES = homeType.options;
export type EntryKind = "grant" | "eligibility" | "cost" | "ber";

async function readJson<T>(
  dir: string,
  file: string,
  schema: ZodType<T>,
): Promise<T> {
  const raw = await readFile(path.join(dir, file), "utf8");
  return schema.parse(JSON.parse(raw));
}

async function writeJson(
  dir: string,
  file: string,
  value: unknown,
): Promise<void> {
  const target = path.join(dir, file);
  const temporary = `${target}.tmp`;

  // Write beside the target and rename, so an interrupted save cannot leave a
  // half-written config file behind.
  await writeFile(temporary, `${formatJson(value)}\n`, "utf8");
  await rename(temporary, target);
}

export async function loadWorkbench(dir = CONFIG_DIR): Promise<{
  grants: GrantEntry[];
  ruleSets: EligibilityEntry[];
  costs: CostEntry[];
  ber: BerImpactEntry[];
  changes: ChangeLogEntry[];
}> {
  const [grants, ruleSets, costs, ber, changes] = await Promise.all([
    readJson(dir, "grants.json", grantsFile),
    readJson(dir, "eligibility.json", eligibilityFile),
    readJson(dir, "costs.json", costsFile),
    readJson(dir, "ber-impact.json", berImpactFile),
    readChangelog(dir),
  ]);

  return { grants, ruleSets, costs, ber, changes };
}

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "");
}

/** Today, as the ISO calendar date the config uses. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function markChecked(
  entry: { status: "NEEDS_VERIFICATION" | "VERIFIED"; lastVerified: string },
  complete: boolean,
): void {
  entry.status = complete ? "VERIFIED" : "NEEDS_VERIFICATION";
  if (complete) entry.lastVerified = today();
}

async function record(
  dir: string,
  kind: EntryKind,
  id: string,
  before: unknown,
  after: { status: "NEEDS_VERIFICATION" | "VERIFIED" },
  quote: string,
): Promise<void> {
  await appendChange(dir, {
    at: today(),
    entry: `${kind}:${id}`,
    status: after.status,
    changes: diffValues(before, after).filter(
      (change) => change.field !== "sourceQuote",
    ),
    quote,
  });
}

export async function saveEntry(
  kind: EntryKind,
  id: string,
  formData: FormData,
  quote: string,
  dir = CONFIG_DIR,
): Promise<void> {
  switch (kind) {
    case "grant":
      return saveGrant(dir, id, formData, quote);
    case "eligibility":
      return saveRuleSet(dir, id, formData, quote);
    case "cost":
      return saveCost(dir, id, formData, quote);
    case "ber":
      return saveBer(dir, id, formData, quote);
  }
}

async function saveGrant(
  dir: string,
  id: string,
  formData: FormData,
  quote: string,
): Promise<void> {
  const grants = await readJson(dir, "grants.json", grantsFile);
  const entry = grants.find((item) => item.id === id);
  if (!entry) throw new Error(`No grant with id "${id}"`);
  const before = structuredClone(entry);

  entry.amountEur = parseAmount(field(formData, "amount"));

  const type = field(formData, "amountType");
  entry.amountType = type ? amountType.parse(type) : null;

  if (entry.amountEur !== null && entry.amountType === null) {
    throw new Error("Choose what the amount is: fixed, per unit, percentage or cap");
  }

  const unit = field(formData, "unit").trim();
  entry.unit = unit || null;
  entry.sourceQuote = quote;

  markChecked(
    entry,
    entry.amountEur !== null ||
      Object.values(entry.amountByHomeType ?? {}).some(
        (amount) => amount !== null && amount !== undefined,
      ),
  );

  await writeJson(dir, "grants.json", grantsFile.parse(grants));
  await record(dir, "grant", id, before, entry, quote);
}

async function saveRuleSet(
  dir: string,
  id: string,
  formData: FormData,
  quote: string,
): Promise<void> {
  const ruleSets = await readJson(dir, "eligibility.json", eligibilityFile);
  const entry = ruleSets.find((item) => item.ruleSetId === id);
  if (!entry) throw new Error(`No rule set with id "${id}"`);
  const before = structuredClone(entry);

  for (const rule of entry.rules) {
    if (NO_VALUE_RULE_TYPES.has(rule.type)) continue;
    rule.value = coerceRuleValue(
      rule.type,
      field(formData, `rule:${rule.id}`),
    );
  }

  entry.sourceQuote = quote;
  markChecked(entry, rulesComplete(entry.rules));

  await writeJson(dir, "eligibility.json", eligibilityFile.parse(ruleSets));
  await record(dir, "eligibility", id, before, entry, quote);
}

async function saveCost(
  dir: string,
  id: string,
  formData: FormData,
  quote: string,
): Promise<void> {
  const costs = await readJson(dir, "costs.json", costsFile);
  const entry = costs.find((item) => item.id === id);
  if (!entry) throw new Error(`No cost entry with id "${id}"`);
  const before = structuredClone(entry);

  for (const type of HOME_TYPES) {
    const low = parseAmount(field(formData, `cost:${type}:low`));
    const high = parseAmount(field(formData, `cost:${type}:high`));
    assertRange(low, high);
    entry.costRangeEur[type] = [low, high];
  }

  entry.sourceQuote = quote;
  const complete = HOME_TYPES.every((type) => {
    const [low, high] = entry.costRangeEur[type];
    return low !== null && high !== null;
  });
  markChecked(entry, complete);

  await writeJson(dir, "costs.json", costsFile.parse(costs));
  await record(dir, "cost", id, before, entry, quote);
}

async function saveBer(
  dir: string,
  id: string,
  formData: FormData,
  quote: string,
): Promise<void> {
  const entries = await readJson(dir, "ber-impact.json", berImpactFile);
  const entry = entries.find((item) => item.id === id);
  if (!entry) throw new Error(`No BER entry with id "${id}"`);
  const before = structuredClone(entry);

  const bandLow = parseAmount(field(formData, "band:low"));
  const bandHigh = parseAmount(field(formData, "band:high"));
  assertRange(bandLow, bandHigh);
  entry.bandSteps = [bandLow, bandHigh];

  const savingLow = parsePercent(field(formData, "saving:low"));
  const savingHigh = parsePercent(field(formData, "saving:high"));
  assertRange(savingLow, savingHigh);
  entry.annualSavingPercent = [savingLow, savingHigh];

  entry.sourceQuote = quote;
  markChecked(
    entry,
    [bandLow, bandHigh, savingLow, savingHigh].every((value) => value !== null),
  );

  await writeJson(dir, "ber-impact.json", berImpactFile.parse(entries));
  await record(dir, "ber", id, before, entry, quote);
}
