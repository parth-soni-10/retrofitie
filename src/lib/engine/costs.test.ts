import { describe, expect, it } from "vitest";
import { rangeFor } from "./costs";
import { makeCost } from "./__fixtures";

describe("rangeFor", () => {
  it("picks the range for the home type", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(rangeFor(cost, "semi_detached")).toEqual({ low: 1200, high: 2400 });
  });

  it("does not reuse another house type's range", () => {
    const cost = makeCost("attic", { detached: [1200, 2400] });

    expect(rangeFor(cost, "semi_detached")).toEqual({ low: null, high: null });
  });

  it("hides the range of an entry that is not verified", () => {
    const unverified = Object.assign(
      makeCost("attic", { semi_detached: [1200, 2400] }),
      { status: "NEEDS_VERIFICATION" as const },
    );

    expect(rangeFor(unverified, "semi_detached")).toEqual({
      low: null,
      high: null,
    });
  });

  it("returns nulls when the measure has no cost entry", () => {
    expect(rangeFor(undefined, "detached")).toEqual({ low: null, high: null });
  });

  it("returns nulls when the home type is missing", () => {
    const cost = makeCost("attic", { semi_detached: [1200, 2400] });

    expect(rangeFor(cost, undefined)).toEqual({ low: null, high: null });
  });
});
