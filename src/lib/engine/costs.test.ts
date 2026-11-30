import { describe, expect, it } from "vitest";
import { costFor } from "./costs";
import { makeCost } from "./__fixtures";

const PRICED = {
  status: "range" as const,
  low: 1200,
  high: 2400,
  checked: "2026-11-29",
};

describe("costFor", () => {
  it("prices the range for the home type", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(costFor(cost, "semi_detached")).toEqual(PRICED);
  });

  it("is pending when only one end has been verified", () => {
    const cost = makeCost("attic", { semi_detached: [1200, null] });

    expect(costFor(cost, "semi_detached")).toEqual({ status: "pending" });
  });

  it("does not reuse another house type's range", () => {
    const cost = makeCost("attic", { detached: [1200, 2400] });

    expect(costFor(cost, "semi_detached")).toEqual({ status: "pending" });
  });

  it("hides the range of an entry that is not verified", () => {
    const unverified = Object.assign(
      makeCost("attic", { semi_detached: [1200, 2400] }),
      { status: "NEEDS_VERIFICATION" as const },
    );

    expect(costFor(unverified, "semi_detached")).toEqual({ status: "pending" });
  });

  it("is pending when the measure has no cost entry", () => {
    expect(costFor(undefined, "detached")).toEqual({ status: "pending" });
  });

  it("is pending when the home type is missing", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(costFor(cost, undefined)).toEqual({ status: "pending" });
  });
});
