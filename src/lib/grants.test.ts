import { describe, expect, it } from "vitest";
import type { GrantEntry } from "@/lib/config";
import { formatEur } from "@/lib/format";
import {
  costEntryFor,
  grantAmountLabel,
  grantAmountRangeFor,
  grantById,
  grantPageTitle,
  grantPath,
  grantPendingLabel,
  grantPendingShortLabel,
  grantSourceLabel,
  hasVerifiedAmount,
  pendingRuleCount,
  planNeighbours,
  planStepFor,
  ruleIsPending,
  ruleSetFor,
  stackingFor,
  verifiedAmountRows,
  verifiedCostRows,
} from "./grants";
import { makeCost, makeGrant, makeRule, makeRuleSet } from "./engine/__fixtures";

describe("grantAmountLabel", () => {
  it("formats a verified fixed amount as euro", () => {
    const entry = makeGrant({
      id: "fixed",
      amountEur: 1500,
      amountType: "fixed",
    });

    expect(grantAmountLabel(entry)).toBe(formatEur(1500));
  });

  it("marks a cap as an upper limit", () => {
    const entry = makeGrant({
      id: "capped",
      amountEur: 1800,
      amountType: "cap",
    });

    expect(grantAmountLabel(entry)).toBe(`Up to ${formatEur(1800)}`);
  });

  it("uses the figure for the home type, and a floor without one", () => {
    const entry = makeGrant({
      id: "per_type",
      amountEur: null,
      amountType: "fixed",
      amountByHomeType: { detached: 2000, apartment: 1100 },
    });

    expect(grantAmountRangeFor(entry, "detached")).toEqual([2000, 2000]);
    expect(grantAmountLabel(entry, "detached")).toBe(formatEur(2000));
    expect(grantAmountLabel(entry)).toBe(`From ${formatEur(1100)}`);
  });

  it("uses the highest cap when no home type is given", () => {
    const entry = makeGrant({
      id: "per_type_cap",
      amountEur: null,
      amountType: "cap",
      amountByHomeType: { detached: 14500, apartment: 11500 },
    });

    expect(grantAmountLabel(entry, "apartment")).toBe(
      `Up to ${formatEur(11500)}`,
    );
    expect(grantAmountLabel(entry)).toBe(`Up to ${formatEur(14500)}`);
  });

  it("formats a route range per home type and across the table", () => {
    const entry = makeGrant({
      id: "route_range",
      amountEur: null,
      amountType: "cap",
      amountRangeByHomeType: {
        detached: [4500, 8000],
        semi_detached: [null, null],
        mid_terrace: [null, null],
        end_terrace: [null, null],
        apartment: [1500, 3000],
        other: [null, null],
      },
    });

    expect(hasVerifiedAmount(entry)).toBe(true);
    expect(grantAmountRangeFor(entry, "detached")).toEqual([4500, 8000]);
    expect(grantAmountLabel(entry, "detached")).toBe(
      `${formatEur(4500)} to ${formatEur(8000)}`,
    );
    expect(grantAmountLabel(entry)).toBe(
      `${formatEur(1500)} to ${formatEur(8000)}`,
    );
  });

  it("hides an amount that is not verified or absent", () => {
    const unverified = makeGrant({
      id: "unverified",
      status: "NEEDS_VERIFICATION",
    });
    const missing = makeGrant({ id: "missing", amountEur: null });

    expect(grantAmountLabel(unverified)).toBeNull();
    expect(grantAmountLabel(missing)).toBeNull();
  });
});

const PAGE_TITLES: Array<[GrantEntry["kind"], string]> = [
  ["grant", "Example: eligibility and support"],
  ["scheme", "Example: eligibility and support"],
  ["finance", "Example: eligibility and repayments"],
  ["cost_only", "Example: what it is and what it costs"],
];

describe("grantPageTitle", () => {
  it.each(PAGE_TITLES)("uses the page title for a %s", (kind, expected) => {
    const entry = makeGrant({ id: kind, name: "Example", kind });

    expect(grantPageTitle(entry)).toBe(expected);
  });
});

const PENDING_COPY: Array<[GrantEntry["kind"], string, string]> = [
  ["grant", "Grant amount being updated, check SEAI", "Amount pending"],
  ["scheme", "Scheme amount being updated, check SEAI", "Amount pending"],
  ["finance", "Rate being updated, check gov.ie", "Rate pending"],
  ["cost_only", "Typical cost being updated, check SEAI", "Cost pending"],
];

describe("pending grant copy", () => {
  it.each(PENDING_COPY)(
    "uses the right long and short copy for a %s",
    (kind, long, short) => {
      const entry = makeGrant({
        id: kind,
        kind,
        status: "NEEDS_VERIFICATION",
      });

      expect(grantPendingLabel(entry)).toBe(long);
      expect(grantPendingShortLabel(entry)).toBe(short);
    },
  );
});

describe("planNeighbours", () => {
  it("returns the next step for the first plan entry", () => {
    const { previous, next } = planNeighbours("ber_assessment");

    expect(previous).toBeNull();
    expect(next?.grantId).toBe("attic_insulation");
  });

  it("returns both sides for a middle step", () => {
    const { previous, next } = planNeighbours("windows_and_external_doors");

    expect(previous?.grantId).toBe("wall_insulation_second_measure");
    expect(next?.grantId).toBe("heating_controls_upgrade");
  });

  it("returns the previous step for the last plan entry", () => {
    const { previous, next } = planNeighbours("solar_pv");

    expect(previous?.grantId).toBe("solar_thermal");
    expect(next).toBeNull();
  });

  it("returns no neighbours for a support outside the plan", () => {
    expect(planNeighbours("one_stop_shop")).toEqual({
      previous: null,
      next: null,
    });
  });
});

describe("ruleIsPending", () => {
  it("treats an always rule as complete", () => {
    expect(ruleIsPending(makeRule("always", null))).toBe(false);
  });

  it("treats a null non-always threshold as pending", () => {
    expect(ruleIsPending(makeRule("yearBuiltBefore", null))).toBe(true);
  });

  it("treats a recorded threshold as complete", () => {
    expect(ruleIsPending(makeRule("yearBuiltBefore", 2000))).toBe(false);
  });
});

describe("pendingRuleCount", () => {
  it("returns zero without a rule set", () => {
    expect(pendingRuleCount(undefined)).toBe(0);
  });

  it("counts only non-always rules whose threshold is null", () => {
    const ruleSet = makeRuleSet("attic_insulation", [
      makeRule("always", null, "always"),
      makeRule("yearBuiltBefore", null, "year"),
      makeRule("wallTypeIn", ["cavity"], "wall"),
      makeRule("propertyUseIn", null, "use"),
    ]);

    expect(pendingRuleCount(ruleSet)).toBe(2);
  });

  it("treats a recorded zero as a checked threshold", () => {
    const ruleSet = makeRuleSet("attic_insulation", [
      makeRule("yearBuiltAfter", 0, "year"),
    ]);

    expect(pendingRuleCount(ruleSet)).toBe(0);
  });
});

describe("wall insulation route range", () => {
  it("uses the internal and external grant caps as a range", () => {
    const entry = grantById("wall_insulation_internal_external");
    const second = grantById("wall_insulation_second_measure");

    if (!entry || !second) throw new Error("wall entries must exist");

    expect(grantAmountLabel(entry, "detached")).toBe(
      `${formatEur(4500)} to ${formatEur(8000)}`,
    );
    expect(grantAmountLabel(entry, "semi_detached")).toBe(
      `${formatEur(3500)} to ${formatEur(6000)}`,
    );
    expect(grantAmountLabel(entry, "mid_terrace")).toBe(
      `${formatEur(2000)} to ${formatEur(3500)}`,
    );
    expect(grantAmountLabel(entry, "apartment")).toBe(
      `${formatEur(1500)} to ${formatEur(3000)}`,
    );
    expect(grantAmountLabel(second, "detached")).toBe(
      `${formatEur(4500)} to ${formatEur(8000)}`,
    );
  });

  it("uses the internal and external cost medians as a range", () => {
    const entry = costEntryFor("wall_insulation_internal_external");

    expect(verifiedCostRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        low: 8600,
        high: 26500,
        median: null,
      },
      {
        homeType: "semi_detached",
        label: "Semi-detached",
        low: 9843,
        high: 23219,
        median: null,
      },
      {
        homeType: "mid_terrace",
        label: "Mid-terrace",
        low: 9804,
        high: 14000,
        median: null,
      },
      {
        homeType: "end_terrace",
        label: "End of terrace",
        low: 9843,
        high: 23219,
        median: null,
      },
      {
        homeType: "apartment",
        label: "Apartment or duplex",
        low: 5736,
        high: 11300,
        median: null,
      },
    ]);
  });
});

describe("verifiedCostRows", () => {
  it("returns no rows for a missing or unverified entry", () => {
    const unverified = makeCost("attic_insulation", {
      semi_detached: [1200, 2400],
    });
    unverified.status = "NEEDS_VERIFICATION";

    expect(verifiedCostRows(undefined)).toEqual([]);
    expect(verifiedCostRows(unverified)).toEqual([]);
  });

  it("keeps complete rows in home-type order, including zero values", () => {
    const entry = makeCost("attic_insulation", {
      detached: [1000, 2000],
      semi_detached: [1200, 2400],
      mid_terrace: [0, 0],
      end_terrace: [null, 1800],
      apartment: [900, null],
      other: [null, null],
    });

    expect(verifiedCostRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        low: 1000,
        high: 2000,
        median: null,
      },
      {
        homeType: "semi_detached",
        label: "Semi-detached",
        low: 1200,
        high: 2400,
        median: null,
      },
      {
        homeType: "mid_terrace",
        label: "Mid-terrace",
        low: 0,
        high: 0,
        median: null,
      },
    ]);
  });

  it("returns no rows when every range is still null", () => {
    expect(verifiedCostRows(makeCost("attic_insulation"))).toEqual([]);
  });

  it("returns median rows when the source publishes no range", () => {
    const entry = makeCost("attic_insulation");
    entry.medianByHomeType = { detached: 2700, apartment: 1515 };

    expect(verifiedCostRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        low: null,
        high: null,
        median: 2700,
      },
      {
        homeType: "apartment",
        label: "Apartment or duplex",
        low: null,
        high: null,
        median: 1515,
      },
    ]);
  });

  it("shows a published median instead of a stored range", () => {
    const entry = makeCost("attic_insulation", { detached: [1000, 2000] });
    entry.medianByHomeType = { detached: 2700 };

    expect(verifiedCostRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        low: null,
        high: null,
        median: 2700,
      },
    ]);
  });

  it("does not show a range for a home type missing from a median entry", () => {
    const entry = makeCost("attic_insulation", { semi_detached: [1000, 2000] });
    entry.medianByHomeType = { detached: 2700 };

    expect(verifiedCostRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        low: null,
        high: null,
        median: 2700,
      },
    ]);
  });
});

describe("verifiedAmountRows", () => {
  it("returns range rows for a route-dependent amount", () => {
    const entry = makeGrant({
      id: "route_range",
      amountEur: null,
      amountType: "cap",
      amountRangeByHomeType: {
        detached: [4500, 8000],
        semi_detached: [null, null],
        mid_terrace: [null, null],
        end_terrace: [null, null],
        apartment: [1500, 3000],
        other: [null, null],
      },
    });

    expect(verifiedAmountRows(entry)).toEqual([
      {
        homeType: "detached",
        label: "Detached",
        amountLabel: `${formatEur(4500)} to ${formatEur(8000)}`,
      },
      {
        homeType: "apartment",
        label: "Apartment or duplex",
        amountLabel: `${formatEur(1500)} to ${formatEur(3000)}`,
      },
    ]);
  });
});

describe("grantSourceLabel", () => {
  it.each([
    ["https://www.seai.ie/grants", "SEAI"],
    [
      "https://www.citizensinformation.ie/en/housing",
      "Citizens Information",
    ],
    ["https://www.gov.ie/en/energy", "gov.ie"],
    ["https://example.com/source", "example.com"],
  ] as const)("labels %s as %s", (url, expected) => {
    expect(grantSourceLabel(url)).toBe(expected);
  });

  it("does not match a lookalike domain", () => {
    expect(grantSourceLabel("https://notcitizensinformation.ie/page")).toBe(
      "notcitizensinformation.ie",
    );
  });

  it("falls back to Source for a missing or invalid URL", () => {
    expect(grantSourceLabel(null)).toBe("Source");
    expect(grantSourceLabel("not a url")).toBe("Source");
  });
});

describe("grantPath and config lookups", () => {
  it("builds the grant path", () => {
    expect(grantPath("attic_insulation")).toBe("/grants/attic_insulation");
  });

  it("finds the grant and its linked records", () => {
    const grant = grantById("heat_pump_system");
    expect(grant).toBeDefined();
    if (!grant) throw new Error("heat_pump_system must exist");

    expect(costEntryFor("heat_pump_system")?.id).toBe("heat_pump_system");
    expect(ruleSetFor(grant)?.grantId).toBe("heat_pump_system");
    expect(planStepFor("heat_pump_system")?.order).toBe(9);
    expect(stackingFor("heat_pump_system")?.id).toBe(
      "boiler_scrappage_with_heat_pump",
    );
  });

  it("returns undefined for an unknown grant", () => {
    expect(grantById("missing")).toBeUndefined();
    expect(costEntryFor("missing")).toBeUndefined();
    expect(planStepFor("missing")).toBeUndefined();
    expect(stackingFor("missing")).toBeUndefined();
  });
});
