import type { EligibilityRule } from "@/lib/config";

/**
 * Pure helpers for the verification workbench.
 *
 * Everything here turns what someone typed into what the config stores. It is
 * kept free of file access so the risky part can be tested directly.
 */

/** Rules decided entirely by the household's answer need no config value. */
export const NO_VALUE_RULE_TYPES: ReadonlySet<EligibilityRule["type"]> = new Set([
  "always",
  "noSolarPvInstalled",
  "receivesQualifyingWelfarePayment",
]);

const NUMBER_RULE_TYPES: ReadonlySet<EligibilityRule["type"]> = new Set([
  "yearBuiltBefore",
  "yearBuiltAfter",
  "minFloorAreaM2",
  "maxFloorAreaM2",
  "heatLossIndicatorAtMost",
]);

const LIST_RULE_TYPES: ReadonlySet<EligibilityRule["type"]> = new Set([
  "propertyUseIn",
  "wallTypeIn",
  "atticInsulationIn",
  "windowTypeIn",
  "mainHeatingFuelIn",
  "requiresAnyMeasure",
  "previousGrantIn",
  "previousGrantNotReceived",
  "doesNotIncludeMeasure",
]);

/** A number, with thousands separators allowed and nothing guessed. */
export function parseAmount(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;

  const plain = text.replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(plain)) {
    throw new Error(`"${text}" is not a number`);
  }

  return Number(plain);
}

/** A percentage, which is an amount that cannot exceed 100. */
export function parsePercent(raw: string): number | null {
  const value = parseAmount(raw);
  if (value !== null && value > 100) {
    throw new Error(`"${raw.trim()}" is above 100%`);
  }
  return value;
}

export function assertRange(
  low: number | null,
  high: number | null,
): void {
  if (low !== null && high !== null && low > high) {
    throw new Error("The low end is above the high end");
  }
}

export function coerceRuleValue(
  type: EligibilityRule["type"],
  raw: string,
): EligibilityRule["value"] {
  const text = raw.trim();
  if (!text) return null;

  if (NUMBER_RULE_TYPES.has(type)) {
    const value = Number(text);
    if (!Number.isFinite(value)) throw new Error(`${type} needs a number`);
    return value;
  }

  if (LIST_RULE_TYPES.has(type)) {
    return text
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return text;
}

export function formatRuleValue(value: EligibilityRule["value"]): string {
  if (value === null) return "";
  return Array.isArray(value) ? value.join(", ") : String(value);
}

/** True when every threshold that needs a value has one. */
export function rulesComplete(rules: readonly EligibilityRule[]): boolean {
  return rules.every(
    (rule) => NO_VALUE_RULE_TYPES.has(rule.type) || rule.value !== null,
  );
}

/**
 * JSON in the style the config files are written in: objects indented, arrays
 * of plain values kept on one line. A save then produces a reviewable diff
 * instead of reflowing every pair in the file.
 */
export function formatJson(value: unknown, depth = 0): string {
  const pad = "  ".repeat(depth);
  const inner = "  ".repeat(depth + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";

    const flat = value.every(
      (item) => item === null || typeof item !== "object",
    );
    if (flat) return `[${value.map((item) => JSON.stringify(item)).join(", ")}]`;

    return `[\n${value
      .map((item) => inner + formatJson(item, depth + 1))
      .join(",\n")}\n${pad}]`;
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";

    return `{\n${entries
      .map(
        ([key, item]) =>
          `${inner}${JSON.stringify(key)}: ${formatJson(item, depth + 1)}`,
      )
      .join(",\n")}\n${pad}}`;
  }

  return JSON.stringify(value);
}
