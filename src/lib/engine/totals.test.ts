import { describe, expect, it } from "vitest";
import { makeGrant } from "./__fixtures";
import { totalsFor } from "./totals";
import type { PlanStep } from "./types";

function step(overrides: Partial<PlanStep> & { grantId: string }): PlanStep {
  return {
    name: overrides.grantId,
    description: "",
    kind: "grant",
    verdict: "eligible",
    standalone: true,
    cost: { status: "pending" },
    ...overrides,
  };
}

const RANGE = (low: number, high: number): PlanStep["cost"] => ({
  status: "checked",
  low,
  high,
  checked: "2026-11-29",
  median: false,
});

describe("totalsFor", () => {
  it("sums standalone costs and deducts fixed grants", () => {
    const plan = [
      step({ grantId: "a", cost: RANGE(1000, 2000) }),
      step({ grantId: "b", cost: RANGE(500, 800) }),
    ];

    expect(
      totalsFor(plan, [
        makeGrant({ id: "a", amountEur: 300 }),
        makeGrant({ id: "b", amountEur: 100 }),
      ]),
    ).toEqual({
      cost: { status: "complete", low: 1500, high: 2800, basis: "range" },
      net: {
        status: "complete",
        low: 1100,
        high: 2400,
        grants: 400,
        basis: "range",
      },
    });
  });

  it("sums a published median as one figure and reports the median basis", () => {
    const plan = [
      step({
        grantId: "a",
        cost: {
          status: "checked",
          low: 2700,
          high: 2700,
          checked: "2026-11-29",
          median: true,
        },
      }),
    ];

    expect(totalsFor(plan, [makeGrant({ id: "a", amountEur: 1500 })])).toEqual({
      cost: { status: "complete", low: 2700, high: 2700, basis: "median" },
      net: {
        status: "complete",
        low: 1200,
        high: 1200,
        grants: 1500,
        basis: "median",
      },
    });
  });

  it("deducts the fixed amount for the selected home type", () => {
    const plan = [step({ grantId: "a", cost: RANGE(1000, 2000) })];
    const grants = [
      makeGrant({
        id: "a",
        amountEur: null,
        amountType: "fixed",
        amountByHomeType: { detached: 300, apartment: 200 },
      }),
    ];

    expect(totalsFor(plan, grants, [], "detached")).toEqual({
      cost: { status: "complete", low: 1000, high: 2000, basis: "range" },
      net: {
        status: "complete",
        low: 700,
        high: 1700,
        grants: 300,
        basis: "range",
      },
    });
  });

  it("names the step that keeps the cost incomplete, and blocks the net", () => {
    const plan = [
      step({ grantId: "a", name: "Attic", cost: RANGE(1000, 2000) }),
      step({ grantId: "b", name: "Walls" }),
    ];

    expect(totalsFor(plan, [makeGrant({ id: "a" }), makeGrant({ id: "b" })])).toEqual({
      cost: { status: "incomplete", missing: ["Walls"] },
      net: { status: "incomplete", missingGrants: [], missingStacking: [] },
    });
  });

  it("keeps the cost complete but the net incomplete without a verified grant", () => {
    const plan = [step({ grantId: "a", name: "Attic", cost: RANGE(1000, 2000) })];

    expect(
      totalsFor(plan, [
        makeGrant({ id: "a", amountEur: null, status: "NEEDS_VERIFICATION" }),
      ]),
    ).toEqual({
      cost: { status: "complete", low: 1000, high: 2000, basis: "range" },
      net: { status: "incomplete", missingGrants: ["Attic"], missingStacking: [] },
    });
  });

  it("does not deduct a cap as if it were a fixed amount", () => {
    const plan = [step({ grantId: "a", name: "Attic", cost: RANGE(1000, 2000) })];

    expect(
      totalsFor(plan, [
        makeGrant({ id: "a", amountType: "cap", amountEur: 500 }),
      ]).net,
    ).toEqual({
      status: "incomplete",
      missingGrants: ["Attic"],
      missingStacking: [],
    });
  });

  it("treats a top-up as money off, not as another job", () => {
    const plan = [
      step({ grantId: "walls", cost: RANGE(1000, 2000) }),
      step({
        grantId: "topup",
        name: "Second measure",
        standalone: false,
        cost: { status: "pending" },
      }),
    ];

    expect(
      totalsFor(plan, [
        makeGrant({ id: "walls", amountEur: 300 }),
        makeGrant({ id: "topup", amountEur: 200, standalone: false }),
      ]),
    ).toEqual({
      cost: { status: "complete", low: 1000, high: 2000, basis: "range" },
      net: {
        status: "complete",
        low: 500,
        high: 1500,
        grants: 500,
        basis: "range",
      },
    });
  });

  it("deducts only grants marked meets the rules", () => {
    const plan = [
      step({ grantId: "eligible", cost: RANGE(1000, 2000) }),
      step({
        grantId: "unclear_checked",
        name: "Unclear with a checked amount",
        verdict: "unclear",
        cost: RANGE(500, 800),
      }),
      step({
        grantId: "unclear_unchecked",
        name: "Unclear without an amount",
        verdict: "unclear",
        cost: RANGE(300, 400),
      }),
    ];
    const grants = [
      makeGrant({ id: "eligible", amountEur: 300 }),
      makeGrant({ id: "unclear_checked", amountEur: 500 }),
      makeGrant({
        id: "unclear_unchecked",
        amountEur: null,
        status: "NEEDS_VERIFICATION",
      }),
    ];

    expect(
      totalsFor(plan, grants, [
        {
          id: "pair",
          label: "Two grants",
          grantIds: ["eligible", "unclear_checked"],
          rule: null,
          capEur: null,
          sourceUrl: "https://example.ie",
          sourceQuote: "Quoted wording",
          lastVerified: "2026-11-29",
          status: "NEEDS_VERIFICATION",
          effectiveFrom: null,
          validUntil: null,
        },
      ]),
    ).toEqual({
      cost: { status: "complete", low: 1800, high: 3200, basis: "range" },
      net: {
        status: "complete",
        low: 1500,
        high: 2900,
        grants: 300,
        basis: "range",
      },
    });
  });

  it("does not deduct a scheme or a loan", () => {
    const plan = [
      step({
        grantId: "route",
        kind: "scheme",
        standalone: true,
        cost: RANGE(1000, 2000),
      }),
    ];

    expect(
      totalsFor(plan, [makeGrant({ id: "route", kind: "scheme", amountEur: 1500 })]),
    ).toEqual({
      cost: { status: "complete", low: 1000, high: 2000, basis: "range" },
      net: {
        status: "complete",
        low: 1000,
        high: 2000,
        grants: 0,
        basis: "range",
      },
    });
  });

  it("keeps the net incomplete while a stacking rule is unverified", () => {
    const plan = [
      step({ grantId: "a", cost: RANGE(1000, 2000) }),
      step({ grantId: "b", cost: RANGE(500, 800) }),
    ];
    const grants = [
      makeGrant({ id: "a", amountEur: 300 }),
      makeGrant({ id: "b", amountEur: 100 }),
    ];

    expect(
      totalsFor(plan, grants, [
        {
          id: "pair",
          label: "Two grants",
          grantIds: ["a", "b"],
          rule: null,
          capEur: null,
          sourceUrl: "https://example.ie",
          sourceQuote: "Quoted wording",
          lastVerified: "2026-11-29",
          status: "NEEDS_VERIFICATION",
          effectiveFrom: null,
          validUntil: null,
        },
      ]).net,
    ).toEqual({
      status: "incomplete",
      missingGrants: [],
      missingStacking: ["Two grants"],
    });
  });

  it("applies a verified combined cap to the grants it covers", () => {
    const plan = [
      step({ grantId: "a", cost: RANGE(1000, 2000) }),
      step({ grantId: "b", cost: RANGE(500, 800) }),
    ];
    const grants = [
      makeGrant({ id: "a", amountEur: 300 }),
      makeGrant({ id: "b", amountEur: 100 }),
    ];

    expect(
      totalsFor(plan, grants, [
        {
          id: "pair",
          label: "Two grants",
          grantIds: ["a", "b"],
          rule: "combined_cap",
          capEur: 250,
          sourceUrl: "https://example.ie",
          sourceQuote: "Quoted wording",
          lastVerified: "2026-11-29",
          status: "VERIFIED",
          effectiveFrom: null,
          validUntil: null,
        },
      ]).net,
    ).toEqual({
      status: "complete",
      low: 1250,
      high: 2550,
      grants: 250,
      basis: "range",
    });
  });

  it("reports an empty plan as zero rather than failing", () => {
    expect(totalsFor([], [])).toEqual({
      cost: { status: "complete", low: 0, high: 0, basis: "range" },
      net: {
        status: "complete",
        low: 0,
        high: 0,
        grants: 0,
        basis: "range",
      },
    });
  });

  it("is incomplete when a plan step has no grant entry at all", () => {
    const plan = [step({ grantId: "missing", name: "Unknown", cost: RANGE(10, 20) })];

    expect(totalsFor(plan, []).net).toEqual({
      status: "incomplete",
      missingGrants: ["Unknown"],
      missingStacking: [],
    });
  });
});
