import { describe, expect, it } from "vitest";
import type { EligibilityRule } from "@/lib/config";
import {
  assertRange,
  coerceRuleValue,
  formatJson,
  formatRuleValue,
  parseAmount,
  parsePercent,
  rulesComplete,
} from "./values";

function rule(
  type: EligibilityRule["type"],
  value: EligibilityRule["value"],
): EligibilityRule {
  return {
    id: "rule",
    type,
    value,
    explanation: "test explanation",
    note: "test rule",
  };
}

describe("parseAmount", () => {
  it("reads a plain number", () => {
    expect(parseAmount("1700")).toBe(1700);
  });

  it("accepts thousands separators", () => {
    expect(parseAmount("1,700")).toBe(1700);
  });

  it("treats a blank field as no value", () => {
    expect(parseAmount("  ")).toBeNull();
  });

  it("refuses words and negative numbers", () => {
    expect(() => parseAmount("about 1700")).toThrow();
    expect(() => parseAmount("-5")).toThrow();
  });
});

describe("parsePercent", () => {
  it("refuses a share above 100", () => {
    expect(() => parsePercent("120")).toThrow();
  });

  it("accepts a normal share", () => {
    expect(parsePercent("12.5")).toBe(12.5);
  });
});

describe("coerceRuleValue", () => {
  it("stores year rules as numbers", () => {
    expect(coerceRuleValue("yearBuiltBefore", "1950")).toBe(1950);
  });

  it("splits list rules on commas", () => {
    expect(coerceRuleValue("wallTypeIn", "cavity, solid")).toEqual([
      "cavity",
      "solid",
    ]);
  });

  it("keeps a text rule as written", () => {
    expect(coerceRuleValue("berAtOrWorseThan", "c2")).toBe("c2");
  });

  it("leaves an empty field null", () => {
    expect(coerceRuleValue("yearBuiltBefore", "")).toBeNull();
  });
});

describe("rulesComplete", () => {
  it("ignores rules decided by the answer", () => {
    expect(
      rulesComplete([
        rule("noSolarPvInstalled", null),
        rule("yearBuiltBefore", 1950),
      ]),
    ).toBe(true);
  });

  it("is false while a threshold is still null", () => {
    expect(rulesComplete([rule("yearBuiltBefore", null)])).toBe(false);
  });
});

describe("formatRuleValue", () => {
  it("joins a list for the input field", () => {
    expect(formatRuleValue(["cavity", "solid"])).toBe("cavity, solid");
  });

  it("shows nothing for a null value", () => {
    expect(formatRuleValue(null)).toBe("");
  });
});

describe("assertRange", () => {
  it("allows an open range", () => {
    expect(() => assertRange(1200, null)).not.toThrow();
  });

  it("refuses an inverted range", () => {
    expect(() => assertRange(2400, 1200)).toThrow();
  });
});

describe("formatJson", () => {
  it("keeps primitive pairs on one line", () => {
    expect(formatJson({ range: [null, 1200] })).toBe(
      '{\n  "range": [null, 1200]\n}',
    );
  });

  it("indents nested objects and arrays of objects", () => {
    expect(formatJson([{ id: "a", value: [1, 2] }])).toBe(
      '[\n  {\n    "id": "a",\n    "value": [1, 2]\n  }\n]',
    );
  });
});
