import { describe, expect, it } from "vitest";
import { costFor } from "./costs";
import { makeCost } from "./__fixtures";

const PRICED = {
  status: "checked" as const,
  low: 1200,
  high: 2400,
  checked: "2026-11-29",
  median: false,
};

describe("costFor", () => {
  it("prices the range for the home type", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(costFor(cost, "semi_detached")).toEqual(PRICED);
  });

  it("prefers a published median over a complete range", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });
    cost.medianByHomeType = { semi_detached: 2101 };

    expect(costFor(cost, "semi_detached")).toEqual({
      status: "checked",
      low: 2101,
      high: 2101,
      checked: "2026-11-29",
      median: true,
    });
  });

  it("does not use a range when the entry has a median for another home type", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });
    cost.medianByHomeType = { detached: 2700 };

    expect(costFor(cost, "semi_detached")).toEqual({ status: "none" });
  });

  it("is pending when only one end has been verified", () => {
    const cost = makeCost("attic", { semi_detached: [1200, null] });

    expect(costFor(cost, "semi_detached")).toEqual({ status: "pending" });
  });

  it("does not reuse another house type's range", () => {
    const cost = makeCost("attic", { detached: [1200, 2400] });

    expect(costFor(cost, "semi_detached")).toEqual({ status: "none" });
  });

  it("hides the range of an entry that is not verified", () => {
    const unverified = Object.assign(
      makeCost("attic", { semi_detached: [1200, 2400] }),
      { status: "NEEDS_VERIFICATION" as const },
    );

    expect(costFor(unverified, "semi_detached")).toEqual({ status: "pending" });
  });

  it("reports no entry when the measure has no cost entry", () => {
    expect(costFor(undefined, "detached")).toEqual({ status: "none" });
  });

  it("uses a published median as a single typical figure", () => {
    const cost = makeCost("attic");
    cost.medianByHomeType = { detached: 2700 };

    expect(costFor(cost, "detached")).toEqual({
      status: "checked",
      low: 2700,
      high: 2700,
      checked: "2026-11-29",
      median: true,
    });
  });

  it("reports no published figure when the home type has none", () => {
    const cost = makeCost("attic", { detached: [1200, 2400] });

    expect(costFor(cost, "other")).toEqual({ status: "none" });
  });

  it("is pending when the home type is missing", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(costFor(cost, undefined)).toEqual({ status: "pending" });
  });
});
