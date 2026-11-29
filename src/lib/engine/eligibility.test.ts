import { describe, expect, it } from "vitest";
import { evaluateGrant } from "./eligibility";
import { answers, makeGrant, makeRule, makeRuleSet } from "./__fixtures";

const grant = makeGrant({ id: "attic" });

describe("evaluateGrant", () => {
  it("is eligible when every rule passes", () => {
    const result = evaluateGrant(
      grant,
      makeRuleSet("attic", [makeRule("wallTypeIn", ["cavity"])]),
      answers({ wallType: "cavity" }),
    );

    expect(result.verdict).toBe("eligible");
    expect(result.rules).toHaveLength(1);
  });

  it("is not eligible when any rule fails, even if another rule is unknown", () => {
    const result = evaluateGrant(
      grant,
      makeRuleSet("attic", [
        makeRule("wallTypeIn", ["cavity"], "wall"),
        makeRule("atticInsulationIn", null, "attic"),
      ]),
      answers({ wallType: "solid" }),
    );

    expect(result.verdict).toBe("not_eligible");
  });

  it("stays unclear when our own threshold is unverified", () => {
    const result = evaluateGrant(
      grant,
      makeRuleSet("attic", [makeRule("yearBuiltBefore", null)]),
      answers(),
    );

    expect(result.verdict).toBe("unclear");
  });

  it("never upgrades a config gap to likely, whatever the rule set says", () => {
    const result = evaluateGrant(
      grant,
      makeRuleSet("attic", [makeRule("yearBuiltBefore", null)], "likely"),
      answers(),
    );

    expect(result.verdict).toBe("unclear");
  });

  it("defers to the rule set when the household was unsure", () => {
    const rule = makeRule("wallTypeIn", ["cavity"]);

    expect(
      evaluateGrant(
        grant,
        makeRuleSet("attic", [rule], "likely"),
        answers({ wallType: "not_sure" }),
      ).verdict,
    ).toBe("likely");

    expect(
      evaluateGrant(
        grant,
        makeRuleSet("attic", [rule], "not_eligible"),
        answers({ wallType: "not_sure" }),
      ).verdict,
    ).toBe("not_eligible");
  });

  it("does not apply a rule set that is not itself verified", () => {
    const unverified = Object.assign(
      makeRuleSet("attic", [makeRule("wallTypeIn", ["cavity"])]),
      { status: "NEEDS_VERIFICATION" as const },
    );

    const result = evaluateGrant(
      grant,
      unverified,
      answers({ wallType: "cavity" }),
    );

    expect(result.verdict).toBe("unclear");
  });

  it("is unclear when the rule set has no entry at all", () => {
    const result = evaluateGrant(grant, undefined, answers());

    expect(result.verdict).toBe("unclear");
    expect(result.rules).toEqual([]);
  });
});
