import { describe, expect, it } from "vitest";
import { diffValues } from "./changelog";

describe("diffValues", () => {
  it("reports only the leaves that moved", () => {
    expect(
      diffValues({ amount: null, unit: "per home" }, { amount: 1700, unit: "per home" }),
    ).toEqual([{ field: "amount", from: "null", to: "1700" }]);
  });

  it("uses array indexes in the path", () => {
    expect(diffValues({ range: [null, null] }, { range: [1200, null] })).toEqual([
      { field: "range.0", from: "null", to: "1200" },
    ]);
  });

  it("says nothing when nothing changed", () => {
    expect(diffValues({ a: 1, b: [true] }, { a: 1, b: [true] })).toEqual([]);
  });

  it("treats a removed key as a change to null", () => {
    expect(diffValues({ a: 1 }, {})).toEqual([
      { field: "a", from: "1", to: "null" },
    ]);
  });
});
