import { describe, expect, it } from "vitest";
import { missingNumbers, numberTokens } from "./source-quote";

describe("numberTokens", () => {
  it("removes thousands separators", () => {
    expect([...numberTokens("€14,500 and €2,000")]).toEqual(["14500", "2000"]);
  });

  it("keeps decimals", () => {
    expect([...numberTokens("2.3 W/(K.m2)")]).toContain("2.3");
  });

  it("deduplicates repeated figures", () => {
    expect([...numberTokens("€2,000 plus €2,000")]).toEqual(["2000"]);
  });
});

describe("missingNumbers", () => {
  it("passes when every quoted figure is on the live page", () => {
    const live =
      "Detached €14,500. Semi-detached €14,500. Apartment €11,500. Up to €2,000 boiler scrappage.";
    const quote =
      "Up to €14,500 for houses and €11,500 for apartments, including a €2,000 boiler scrappage grant.";

    expect(missingNumbers(live, quote)).toEqual([]);
  });

  it("names a figure that is not on the live page", () => {
    expect(
      missingNumbers("The grant is €2,000.", "The grant is €2,000, or €4,000."),
    ).toEqual(["4000"]);
  });

  it("treats comma and plain thousands the same", () => {
    expect(missingNumbers("The grant is 1800.", "The grant is €1,800.")).toEqual(
      [],
    );
  });
});
