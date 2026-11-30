/**
 * Config gate.
 *
 * Run with `npm run check:config` in development, and with `--strict` (or
 * STRICT_CONFIG=1) in a production build. Development warns about entries that
 * are still unverified; production refuses to build. Stale dates always fail,
 * because "we haven't looked at this since March" is a correctness problem
 * whether or not you are shipping.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ZodType } from "zod";
import { UNVERIFIED_AMOUNT_COPY } from "../src/lib/config/copy";
import { NOT_SURE } from "../src/lib/questionnaire/schema";
import { questions } from "../src/lib/questionnaire/questions";
import {
  costsFile,
  eligibilityFile,
  grantsFile,
  metaEntry,
  planFile,
  ruleNeedsThreshold,
  stackingFile,
  wallRouteMismatch,
} from "../src/lib/config/schema";

const configDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "config",
);

const MAX_AGE_DAYS = 90;
const strict =
  process.argv.includes("--strict") || process.env.STRICT_CONFIG === "1";

type Problem = { file: string; message: string };

const errors: Problem[] = [];
const warnings: Problem[] = [];

function fail(file: string, message: string) {
  errors.push({ file, message });
}

function warn(file: string, message: string) {
  warnings.push({ file, message });
}

function load<T>(file: string, schema: ZodType<T>): T | undefined {
  let raw: unknown;

  try {
    raw = JSON.parse(readFileSync(path.join(configDir, file), "utf8"));
  } catch (error) {
    fail(file, `Could not be read or parsed as JSON: ${(error as Error).message}`);
    return undefined;
  }

  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;

  for (const issue of parsed.error.issues) {
    fail(file, `${issue.path.join(".") || "(root)"}: ${issue.message}`);
  }
  return undefined;
}

/** Whole days between an ISO date and today, or null if the date is unusable. */
function ageInDays(isoDate: string): number | null {
  const then = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(then)) return null;
  return Math.floor((Date.now() - then) / 86_400_000);
}

function checkDate(file: string, label: string, isoDate: string) {
  const age = ageInDays(isoDate);

  if (age === null) {
    fail(file, `${label}: lastVerified is not a usable date`);
  } else if (age < -1) {
    fail(file, `${label}: lastVerified is in the future (${isoDate})`);
  } else if (age > MAX_AGE_DAYS) {
    fail(
      file,
      `${label}: lastVerified ${isoDate} is ${age} days old (limit ${MAX_AGE_DAYS})`,
    );
  }
}

type ProvenanceEntry = {
  id?: string;
  ruleSetId?: string;
  kind?: "grant" | "scheme" | "finance" | "cost_only";
  lastVerified: string;
  status: "NEEDS_VERIFICATION" | "VERIFIED";
  amountEur?: number | null;
  amountByHomeType?: Record<string, number | null> | null;
  amountRangeByHomeType?: Record<string, [number | null, number | null]> | null;
  costRangeEur?: Record<string, [number | null, number | null]>;
  medianByHomeType?: Record<string, number | null> | null;
  sourceUrl?: string | null;
  sourceQuote?: string | null;
};

/**
 * A verified entry must be complete: a real amount and a source to point at.
 * Entries without an amountEur (eligibility, meta) skip that half naturally,
 * because undefined is not null.
 */
function amountRecorded(entry: ProvenanceEntry): boolean {
  if (entry.amountEur !== undefined && entry.amountEur !== null) return true;

  if (
    Object.values(entry.amountRangeByHomeType ?? {}).some(
      ([low, high]) => low !== null && high !== null,
    )
  ) {
    return true;
  }

  return Object.values(entry.amountByHomeType ?? {}).some(
    (amount) => amount !== null && amount !== undefined,
  );
}

/** A cost entry has a usable figure when a range is complete or a median exists. */
function costFigureRecorded(entry: ProvenanceEntry): boolean {
  if (
    Object.values(entry.medianByHomeType ?? {}).some(
      (amount) => amount !== null && amount !== undefined,
    )
  ) {
    return true;
  }

  return Object.values(entry.costRangeEur ?? {}).some(
    ([low, high]) => low !== null && high !== null,
  );
}

function checkProvenance(
  file: string,
  entry: ProvenanceEntry,
  options: { requiresAmount?: boolean; hasAmount?: boolean } = {},
) {
  const label = entry.id ?? entry.ruleSetId ?? "(unnamed entry)";
  checkDate(file, label, entry.lastVerified);

  if (entry.status !== "VERIFIED") return;

  const requiresAmount = options.requiresAmount ?? false;
  const hasAmount = options.hasAmount ?? amountRecorded(entry);
  if (requiresAmount && !hasAmount) {
    fail(file, `${label}: VERIFIED with no checked amount`);
  }
  if (!entry.sourceUrl) {
    fail(file, `${label}: VERIFIED with no sourceUrl`);
  }
  if (!entry.sourceQuote) {
    fail(file, `${label}: VERIFIED with no sourceQuote`);
  }
}

function checkDuplicates(file: string, ids: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) fail(file, `Duplicate id "${id}"`);
    seen.add(id);
  }
}

const grants = load("grants.json", grantsFile);
const costs = load("costs.json", costsFile);
const eligibility = load("eligibility.json", eligibilityFile);
const meta = load("meta.json", metaEntry);
const plan = load("plan.json", planFile);
const stacking = load("stacking.json", stackingFile);

if (grants) {
  checkDuplicates("grants.json", grants.map((entry) => entry.id));
  for (const entry of grants) {
    checkProvenance("grants.json", entry, {
      requiresAmount: entry.kind === "grant" || entry.kind === "finance",
      hasAmount: amountRecorded(entry),
    });

    if (entry.amountByHomeType && entry.amountRangeByHomeType) {
      fail(
        "grants.json",
        `${entry.id}: has both a single amount and a route range; choose one`,
      );
    }

    for (const [homeType, [low, high]] of Object.entries(
      entry.amountRangeByHomeType ?? {},
    )) {
      if (low !== null && high !== null && low > high) {
        fail(
          "grants.json",
          `${entry.id}/${homeType}: range low ${low} is above high ${high}`,
        );
      }
    }
  }

  const costIds = new Set((costs ?? []).map((entry) => entry.id));
  const ruleSetIds = new Set((eligibility ?? []).map((entry) => entry.ruleSetId));

  for (const entry of grants) {
    const isOwnStep = entry.kind === "grant" && entry.standalone;

    if (isOwnStep && !costIds.has(entry.id)) {
      warn("costs.json", `No published cost figure for grant "${entry.id}"`);
    }
    if (!ruleSetIds.has(entry.eligibility.ruleSetId)) {
      fail(
        "eligibility.json",
        `Grant "${entry.id}" points at rule set "${entry.eligibility.ruleSetId}", which does not exist`,
      );
    }
  }
}

if (costs) {
  checkDuplicates("costs.json", costs.map((entry) => entry.id));
  for (const entry of costs) {
    checkProvenance("costs.json", entry, {
      requiresAmount: true,
      hasAmount: costFigureRecorded(entry),
    });
  }
}

if (eligibility) {
  checkDuplicates(
    "eligibility.json",
    eligibility.map((entry) => entry.ruleSetId),
  );
  for (const entry of eligibility) checkProvenance("eligibility.json", entry);

  const grantIds = new Set((grants ?? []).map((entry) => entry.id));

  for (const entry of eligibility) {
    if (grants && !grantIds.has(entry.grantId)) {
      fail(
        "eligibility.json",
        `Rule set "${entry.ruleSetId}" points at grant "${entry.grantId}", which does not exist`,
      );
    }

    for (const rule of entry.rules) {
      // Unverified thresholds are the expected state until the real SEAI
      // values are filled in. They still have to be visible.
      if (ruleNeedsThreshold(rule) && rule.value === null) {
        warn(
          "eligibility.json",
          `${entry.ruleSetId}/${rule.id}: threshold value is still null`,
        );
      }
    }
  }
}

if (stacking) {
  checkDuplicates("stacking.json", stacking.map((entry) => entry.id));
  const grantIds = new Set((grants ?? []).map((entry) => entry.id));

  for (const entry of stacking) {
    checkProvenance("stacking.json", entry);

    for (const id of entry.grantIds) {
      if (grants && !grantIds.has(id)) {
        fail("stacking.json", `"${entry.id}" references "${id}", which is not a grant`);
      }
    }

    if (entry.status !== "VERIFIED") continue;
    if (entry.rule === null) {
      fail("stacking.json", `${entry.id}: VERIFIED with no stacking rule`);
    } else if (
      entry.rule === "combined_cap" &&
      entry.capEur === null &&
      !Object.values(entry.capByHomeType ?? {}).some(
        (amount) => amount !== null && amount !== undefined,
      )
    ) {
      fail("stacking.json", `${entry.id}: combined_cap with no cap`);
    } else if (entry.rule === "stackable" && entry.capEur !== null) {
      fail("stacking.json", `${entry.id}: stackable with a cap`);
    }
  }
}

if (plan && grants && eligibility) {
  const grantIds = new Set(grants.map((entry) => entry.id));
  const grantsById = new Map(grants.map((entry) => [entry.id, entry]));
  const ruleSetsById = new Map(
    eligibility.map((entry) => [entry.ruleSetId, entry]),
  );
  const placed = new Set<string>();
  const optionValues = new Map(
    questions.map((question) => [
      question.id as string,
      new Set(question.options.map((option) => option.value)),
    ]),
  );

  for (const step of plan.steps) {
    if (!step.when) continue;

    for (const [field, values] of Object.entries(step.when)) {
      const allowed = optionValues.get(field);

      if (!allowed) {
        fail(
          "plan.json",
          `Step "${step.grantId}" conditions on "${field}", which is not a questionnaire question`,
        );
        continue;
      }

      for (const value of values ?? []) {
        if (value === NOT_SURE) {
          fail(
            "plan.json",
            `Step "${step.grantId}" conditions on not_sure, which never filters`,
          );
        } else if (!allowed.has(value)) {
          fail(
            "plan.json",
            `Step "${step.grantId}" conditions on ${field} = "${value}", which is not an option`,
          );
        }
      }
    }
  }

  for (const step of plan.steps) {
    const route = step.when?.wallType;
    const grant = grantsById.get(step.grantId);
    if (!grant) continue;

    const ruleSet = ruleSetsById.get(grant.eligibility.ruleSetId);
    if (!ruleSet) continue;

    const wallRules = ruleSet.rules.filter((rule) => rule.type === "wallTypeIn");

    if (wallRules.length === 0) {
      if (route) {
        fail(
          "plan.json",
          `Step "${step.grantId}" routes wall types but rule set "${ruleSet.ruleSetId}" has no wallTypeIn rule to agree with`,
        );
      }
      continue;
    }

    if (!route) {
      fail(
        "plan.json",
        `Step "${step.grantId}" has a wallTypeIn eligibility rule but no wall-type route, so it would show for every wall type`,
      );
      continue;
    }

    for (const rule of wallRules) {
      const mismatch = wallRouteMismatch(route, rule.value);

      if (mismatch) {
        fail(
          "plan.json",
          `Step "${step.grantId}" wall-type route disagrees with ${ruleSet.ruleSetId}/${rule.id}: ${mismatch}`,
        );
      }
    }
  }

  for (const step of plan.steps) {
    if (!grantIds.has(step.grantId)) {
      fail("plan.json", `Step "${step.grantId}" is not a grant id`);
    }
    if (placed.has(step.grantId)) {
      fail("plan.json", `"${step.grantId}" appears more than once in the order`);
    }
    placed.add(step.grantId);
  }

  for (const [work, ids] of Object.entries(plan.works)) {
    for (const id of ids) {
      if (!grantIds.has(id)) {
        fail("plan.json", `Work "${work}" points at "${id}", which does not exist`);
      }
    }
  }

  const worksQuestion = optionValues.get("intendedWorks");

  if (worksQuestion) {
    const mappedWorks = new Set(Object.keys(plan.works));

    for (const work of mappedWorks) {
      if (!worksQuestion.has(work)) {
        fail(
          "plan.json",
          `Work "${work}" is not an option on the intendedWorks question`,
        );
      }
    }

    for (const work of worksQuestion) {
      if (work !== NOT_SURE && !mappedWorks.has(work)) {
        fail(
          "plan.json",
          `intendedWorks option "${work}" has no plan mapping, so choosing it would leave out its steps`,
        );
      }
    }
  }

  for (const id of plan.alwaysInclude) {
    if (!grantIds.has(id)) {
      fail("plan.json", `alwaysInclude points at "${id}", which does not exist`);
    }
    if (!placed.has(id)) {
      fail("plan.json", `"${id}" is always included but has no order`);
    }
  }

  for (const grant of grants) {
    if (grant.kind === "grant" && grant.standalone && !placed.has(grant.id)) {
      warn(
        "plan.json",
        `"${grant.id}" is a standalone measure with no plan position, so it can never be recommended`,
      );
    }
  }
}

if (meta) {
  checkDate("meta.json", "meta.json", meta.lastVerified);

  if (meta.contactEmail === null) {
    warn("meta.json", "contactEmail is null — required before launch (GDPR contact)");
  }
}

const unverified = [
  ...(grants ?? []),
  ...(costs ?? []),
  ...(eligibility ?? []),
  ...(stacking ?? []),
].filter((entry) => entry.status === "NEEDS_VERIFICATION").length;

if (unverified > 0) {
  const message = `${unverified} config entries are still NEEDS_VERIFICATION`;

  if (strict) {
    fail("config", `${message}. Production builds require verified data.`);
  } else {
    warn("config", message);
  }
}

const amountGrants = (grants ?? []).filter(
  (entry) => entry.kind === "grant" || entry.kind === "finance",
);
const nullAmounts = amountGrants.filter(
  (entry) => !amountRecorded(entry),
).length;

if (nullAmounts > 0) {
  warn(
    "grants.json",
    `${nullAmounts} of ${amountGrants.length} grant or loan amounts have no checked figure, so the UI will say "${UNVERIFIED_AMOUNT_COPY}"`,
  );
}

function report(problems: Problem[]) {
  for (const problem of problems) {
    console.log(`  ${problem.file}: ${problem.message}`);
  }
}

console.log("\nConfig check\n");

if (errors.length > 0) {
  console.log(`FAIL — ${errors.length} error(s):\n`);
  report(errors);
}

if (warnings.length > 0) {
  console.log(`WARN — ${warnings.length} warning(s):\n`);
  report(warnings);
}

if (errors.length > 0) {
  console.log(
    `\n${errors.length} error(s) must be fixed. TODO_VERIFY.md lists the values still needed.`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `OK — ${grants?.length ?? 0} grants, ${costs?.length ?? 0} cost entries, ` +
      `${eligibility?.length ?? 0} rule sets, ` +
      `${stacking?.length ?? 0} stacking rules.`,
  );
  console.log(
    warnings.length === 0
      ? "All entries verified and in date."
      : "Warnings do not fail this check. Use --strict before a production build.",
  );
  process.exitCode = 0;
}
