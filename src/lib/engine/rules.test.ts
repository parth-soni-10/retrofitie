import { describe, expect, it } from "vitest";
import { evaluateRule } from "./rules";
import { answers, makeRule } from "./__fixtures";

describe("evaluateRule", () => {
  it("passes an always rule without reading any answer", () => {
    expect(evaluateRule(makeRule("always", null), answers()).outcome).toBe(
      "pass",
    );
  });

  it("never evaluates a rule whose threshold is still null", () => {
    const result = evaluateRule(
      makeRule("wallTypeIn", null),
      answers({ wallType: "cavity" }),
    );

    expect(result).toMatchObject({ outcome: "unknown", reason: "unverified" });
  });

  describe("build year", () => {
    it("passes when the whole decade is before the cut-off", () => {
      const result = evaluateRule(
        makeRule("yearBuiltBefore", 1950),
        answers({ buildYear: "before_1940" }),
      );

      expect(result.outcome).toBe("pass");
    });

    it("fails when the whole decade is after the cut-off", () => {
      const result = evaluateRule(
        makeRule("yearBuiltBefore", 1950),
        answers({ buildYear: "1991_2005" }),
      );

      expect(result.outcome).toBe("fail");
    });

    it("is unsure when the decade straddles the cut-off", () => {
      const result = evaluateRule(
        makeRule("yearBuiltBefore", 1950),
        answers({ buildYear: "1940_1970" }),
      );

      expect(result.outcome).toBe("unknown");
    });

    it("is unsure when the household does not know the year", () => {
      const result = evaluateRule(
        makeRule("yearBuiltBefore", 1950),
        answers({ buildYear: "not_sure" }),
      );

      expect(result).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });

    it("handles yearBuiltAfter in the same band", () => {
      expect(
        evaluateRule(
          makeRule("yearBuiltAfter", 1990),
          answers({ buildYear: "1991_2005" }),
        ).outcome,
      ).toBe("pass");

      expect(
        evaluateRule(
          makeRule("yearBuiltAfter", 2000),
          answers({ buildYear: "before_1940" }),
        ).outcome,
      ).toBe("fail");
    });
  });

  describe("value rules", () => {
    it("passes propertyUseIn when the answer is allowed", () => {
      expect(
        evaluateRule(
          makeRule("propertyUseIn", ["owner_occupier", "landlord"]),
          answers({ propertyUse: "owner_occupier" }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails propertyUseIn when it is not", () => {
      expect(
        evaluateRule(
          makeRule("propertyUseIn", ["owner_occupier"]),
          answers({ propertyUse: "tenant" }),
        ).outcome,
      ).toBe("fail");
    });

    it("checks the wall type", () => {
      expect(
        evaluateRule(
          makeRule("wallTypeIn", ["cavity"]),
          answers({ wallType: "solid" }),
        ).outcome,
      ).toBe("fail");
    });

    it("checks the attic state", () => {
      expect(
        evaluateRule(
          makeRule("atticInsulationIn", ["none", "some"]),
          answers({ atticInsulation: "none" }),
        ).outcome,
      ).toBe("pass");
    });

    it("checks the window type", () => {
      expect(
        evaluateRule(
          makeRule("windowTypeIn", ["single"]),
          answers({ windowType: "double_modern" }),
        ).outcome,
      ).toBe("fail");
    });

    it("checks the heating fuel", () => {
      expect(
        evaluateRule(
          makeRule("mainHeatingFuelIn", ["oil", "gas"]),
          answers({ heatingFuel: "oil" }),
        ).outcome,
      ).toBe("pass");
    });

    it("treats a missing answer as unsure, not as a pass", () => {
      const result = evaluateRule(
        makeRule("wallTypeIn", ["cavity"]),
        answers({ wallType: undefined }),
      );

      expect(result).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });
  });

  describe("solar and grants", () => {
    it("passes noSolarPvInstalled when there is no PV", () => {
      expect(
        evaluateRule(
          makeRule("noSolarPvInstalled", null),
          answers({ hasSolarPv: "no" }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails noSolarPvInstalled when there is", () => {
      expect(
        evaluateRule(
          makeRule("noSolarPvInstalled", null),
          answers({ hasSolarPv: "yes" }),
        ).outcome,
      ).toBe("fail");
    });

    it("passes the previous grant rule only when nothing was claimed", () => {
      expect(
        evaluateRule(
          makeRule("previousGrantNotReceivedSince", "2011-01-01"),
          answers({ previousGrants: ["none"] }),
        ).outcome,
      ).toBe("pass");
    });

    it("cannot rule a past grant in or out without a date", () => {
      const result = evaluateRule(
        makeRule("previousGrantNotReceivedSince", "2011-01-01"),
        answers({ previousGrants: ["cavity_wall"] }),
      );

      expect(result).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });

    it("fails when the excluded grant was claimed", () => {
      expect(
        evaluateRule(
          makeRule("previousGrantNotReceived", ["attic"]),
          answers({ previousGrants: ["attic", "cavity_wall"] }),
        ).outcome,
      ).toBe("fail");
    });

    it("passes previousGrantNotReceived when another grant was claimed", () => {
      expect(
        evaluateRule(
          makeRule("previousGrantNotReceived", ["attic"]),
          answers({ previousGrants: ["cavity_wall"] }),
        ).outcome,
      ).toBe("pass");
    });

    it("passes previousGrantIn only when a required grant was claimed", () => {
      expect(
        evaluateRule(
          makeRule("previousGrantIn", ["cavity_wall", "internal_wall"]),
          answers({ previousGrants: ["internal_wall"] }),
        ).outcome,
      ).toBe("pass");

      expect(
        evaluateRule(
          makeRule("previousGrantIn", ["cavity_wall"]),
          answers({ previousGrants: ["none"] }),
        ).outcome,
      ).toBe("fail");
    });
  });

  describe("welfare payment", () => {
    it("passes on yes", () => {
      expect(
        evaluateRule(
          makeRule("receivesQualifyingWelfarePayment", null),
          answers({ welfarePayment: "yes" }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails on no", () => {
      expect(
        evaluateRule(
          makeRule("receivesQualifyingWelfarePayment", null),
          answers({ welfarePayment: "no" }),
        ).outcome,
      ).toBe("fail");
    });
  });

  describe("measures", () => {
    it("passes when the required measure is in the works", () => {
      expect(
        evaluateRule(
          makeRule("requiresMeasure", "heat_pump"),
          answers({ intendedWorks: ["attic", "heat_pump"] }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails when the required measure is absent", () => {
      expect(
        evaluateRule(
          makeRule("requiresMeasure", "heat_pump"),
          answers({ intendedWorks: ["attic"] }),
        ).outcome,
      ).toBe("fail");
    });

    it("is unsure when the works are not decided", () => {
      const result = evaluateRule(
        makeRule("requiresMeasure", "heat_pump"),
        answers({ intendedWorks: ["not_sure"] }),
      );

      expect(result).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });

    it("passes requiresAnyMeasure on any overlap", () => {
      expect(
        evaluateRule(
          makeRule("requiresAnyMeasure", ["attic", "walls"]),
          answers({ intendedWorks: ["walls"] }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails doesNotIncludeMeasure when the excluded work is selected", () => {
      expect(
        evaluateRule(
          makeRule("doesNotIncludeMeasure", ["heat_pump"]),
          answers({ intendedWorks: ["attic", "heat_pump"] }),
        ).outcome,
      ).toBe("fail");
    });

    it("passes doesNotIncludeMeasure when the excluded work is absent", () => {
      expect(
        evaluateRule(
          makeRule("doesNotIncludeMeasure", ["heat_pump"]),
          answers({ intendedWorks: ["attic"] }),
        ).outcome,
      ).toBe("pass");
    });
  });

  describe("heat loss indicator", () => {
    it("passes at 2.3 or lower", () => {
      expect(
        evaluateRule(
          makeRule("heatLossIndicatorAtMost", 2.3),
          answers({ buildYear: "1940_1970", heatLossIndicator: "2_3_or_lower" }),
        ).outcome,
      ).toBe("pass");
    });

    it("stays unsure above 2.3 because fabric works can still fix it", () => {
      expect(
        evaluateRule(
          makeRule("heatLossIndicatorAtMost", 2.3),
          answers({ buildYear: "1940_1970", heatLossIndicator: "above_2_3" }),
        ),
      ).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });

    it("passes for a home built from 2007 even without an assessment", () => {
      expect(
        evaluateRule(
          makeRule("heatLossIndicatorAtMost", 2.3),
          answers({
            buildYear: "2016_or_later",
            heatLossIndicator: "not_assessed",
          }),
        ).outcome,
      ).toBe("pass");
    });

    it("stays unsure for an older home with no assessment", () => {
      expect(
        evaluateRule(
          makeRule("heatLossIndicatorAtMost", 2.3),
          answers({ buildYear: "1940_1970", heatLossIndicator: "not_assessed" }),
        ),
      ).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });
  });

  describe("BER", () => {
    it("passes berAtOrWorseThan when the home is worse", () => {
      expect(
        evaluateRule(
          makeRule("berAtOrWorseThan", "c"),
          answers({ berRating: "e" }),
        ).outcome,
      ).toBe("pass");
    });

    it("fails berAtOrWorseThan when the home is better", () => {
      expect(
        evaluateRule(
          makeRule("berAtOrWorseThan", "c"),
          answers({ berRating: "a" }),
        ).outcome,
      ).toBe("fail");
    });

    it("is unsure when there is no certificate", () => {
      const result = evaluateRule(
        makeRule("berAtOrWorseThan", "c"),
        answers({ berRating: "none" }),
      );

      expect(result).toMatchObject({ outcome: "unknown", reason: "unsure" });
    });

    it("passes berTargetReachable only when already at the target", () => {
      expect(
        evaluateRule(
          makeRule("berTargetReachable", "b"),
          answers({ berRating: "b" }),
        ).outcome,
      ).toBe("pass");

      expect(
        evaluateRule(
          makeRule("berTargetReachable", "b"),
          answers({ berRating: "d" }),
        ).outcome,
      ).toBe("unknown");
    });
  });

  it("ignores a threshold that exists but is not verified", () => {
    const result = evaluateRule(
      makeRule("wallTypeIn", ["cavity"]),
      answers({ wallType: "cavity" }),
      false,
    );

    expect(result).toMatchObject({ outcome: "unknown", reason: "unverified" });
  });

  it("reports an unimplemented rule type as unsupported", () => {
    const result = evaluateRule(
      makeRule("minFloorAreaM2", 50),
      answers(),
    );

    expect(result).toMatchObject({ outcome: "unknown", reason: "unsupported" });
  });
});
