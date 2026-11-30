import { describe, expect, it } from "vitest";
import { makeBer } from "./__fixtures";
import { berFor } from "./ber";

describe("berFor", () => {
  it("returns the range only when all four figures are real", () => {
    expect(berFor(makeBer("attic", [1, 2], [8, 14]))).toEqual({
      status: "estimate",
      bandLow: 1,
      bandHigh: 2,
      savingLow: 8,
      savingHigh: 14,
      method: "Fixture method",
      checked: "2026-11-29",
    });
  });

  it("is pending when the entry is not verified", () => {
    expect(berFor(makeBer("attic", [1, 2], [8, 14], "NEEDS_VERIFICATION"))).toEqual({
      status: "pending",
    });
  });

  it("is pending when one end is still null", () => {
    expect(berFor(makeBer("attic", [1, null], [8, 14]))).toEqual({
      status: "pending",
    });
  });

  it("is pending when there is no entry", () => {
    expect(berFor(undefined)).toEqual({ status: "pending" });
  });
});
