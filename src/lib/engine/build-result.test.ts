import { describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { buildResult } from "./index";
import {
  answers,
  makeCost,
  makeData,
  makeGrant,
  makeRule,
  makeRuleSet,
} from "./__fixtures";

const DATA = makeData({
  grants: [makeGrant({ id: "a" }), makeGrant({ id: "b" })],
  eligibility: [
    makeRuleSet("a", [makeRule("wallTypeIn", ["cavity"])]),
    makeRuleSet("b", [makeRule("wallTypeIn", ["solid"])]),
  ],
  costs: [makeCost("a", { semi_detached: [100, 200] })],
  plan: {
    works: { attic: ["a"], walls: ["b"] },
    alwaysInclude: [],
    steps: [
      { grantId: "a", order: 1 },
      { grantId: "b", order: 2 },
    ],
  },
});

const SHIPPED = {
  grants: config.grants,
  eligibility: config.eligibility,
  costs: config.costs,
  berImpact: config.berImpact,
  stacking: config.stacking,
  plan: config.plan,
};

describe("buildResult", () => {
  it("counts the verdicts the page reports", () => {
    const result = buildResult(answers({ intendedWorks: ["attic"] }), DATA);

    expect(result.summary).toMatchObject({ eligible: 1, unclear: 0 });
    expect(result.grants.map((grant) => grant.verdict)).toEqual([
      "eligible",
      "not_eligible",
    ]);
  });

  it("counts verified amounts", () => {
    expect(buildResult(answers(), DATA).summary.amountsConfirmed).toBe(2);
  });

  it("leaves both totals incomplete while the shipped figures are null", () => {
    const result = buildResult(answers(), SHIPPED);

    expect(result.totals.cost.status).toBe("incomplete");
    expect(result.totals.net.status).toBe("incomplete");
  });

  it("counts nothing when the amounts are still null", () => {
    const unverified = makeData({
      grants: [
        makeGrant({
          id: "a",
          amountEur: null,
          status: "NEEDS_VERIFICATION",
        }),
      ],
      eligibility: [makeRuleSet("a", [makeRule("always", null)])],
    });

    expect(buildResult(answers(), unverified).summary.amountsConfirmed).toBe(0);
  });

  it("lists the questions answered not sure", () => {
    const result = buildResult(
      answers({ welfarePayment: "not_sure", wallType: "not_sure" }),
      DATA,
    );

    expect(result.unsureFields).toEqual(["wallType", "welfarePayment"]);
  });

  it("keeps grants that do not qualify out of the plan", () => {
    const result = buildResult(
      answers({ intendedWorks: ["attic", "walls"] }),
      DATA,
    );

    expect(result.plan.map((step) => step.grantId)).toEqual(["a"]);
  });

  it("sends a timber-frame house to the internal or external wall route", () => {
    const result = buildResult(
      answers({ intendedWorks: ["walls"], wallType: "timber_frame" }),
      SHIPPED,
    );
    const wallSteps = result.plan.filter((step) =>
      step.grantId.includes("wall"),
    );

    expect(wallSteps.map((step) => step.grantId)).toEqual([
      "wall_insulation_internal_external",
    ]);
    expect(wallSteps.every((step) => step.verdict === "unclear")).toBe(true);
  });

  it.each([
    {
      wallType: "cavity" as const,
      expected: ["cavity_wall_insulation"],
    },
    {
      wallType: "solid" as const,
      expected: ["wall_insulation_internal_external"],
    },
  ])("routes $wallType walls to one wall step", ({ wallType, expected }) => {
    const result = buildResult(
      answers({ intendedWorks: ["walls"], wallType }),
      SHIPPED,
    );
    const wallSteps = result.plan.filter((step) =>
      step.grantId.includes("wall"),
    );

    expect(wallSteps.map((step) => step.grantId)).toEqual(expected);
  });

  it("shows the second wall measure only after a cavity or internal wall grant", () => {
    const planFor = (
      previousGrants: (
        | "none"
        | "cavity_wall"
        | "internal_wall"
        | "external_wall"
      )[],
    ) =>
      buildResult(
        answers({
          intendedWorks: ["walls"],
          wallType: "cavity",
          previousGrants,
        }),
        SHIPPED,
      ).plan
        .filter((step) => step.grantId.includes("wall"))
        .map((step) => step.grantId);

    expect(planFor(["none"])).not.toContain(
      "wall_insulation_second_measure",
    );
    expect(planFor(["cavity_wall"])).toContain(
      "wall_insulation_second_measure",
    );
    expect(planFor(["internal_wall"])).toContain(
      "wall_insulation_second_measure",
    );
    expect(planFor(["external_wall"])).not.toContain(
      "wall_insulation_second_measure",
    );
  });

  it("only marks a BER impact as pending when the measure has an entry", () => {
    const result = buildResult(
      answers({ intendedWorks: ["heat_pump"], heatingFuel: "oil" }),
      SHIPPED,
    );
    const ber = (grantId: string) =>
      result.plan.find((step) => step.grantId === grantId)?.ber;

    expect(ber("ber_assessment")).toEqual({ status: "none" });
    expect(ber("boiler_scrappage")).toEqual({ status: "none" });
    expect(ber("heat_pump_system")).toEqual({ status: "pending" });
  });

  it("returns an empty plan for empty answers without throwing", () => {
    const result = buildResult({}, makeData());

    expect(result.plan).toEqual([]);
    expect(result.grants).toEqual([]);
  });

  it("only calls a shipped grant eligible when every rule passed", () => {
    const result = buildResult(answers(), SHIPPED);

    for (const grant of result.grants) {
      if (grant.verdict !== "eligible") continue;
      expect(grant.rules.every((rule) => rule.outcome === "pass")).toBe(true);
    }
  });

  it("always explains an unclear verdict with a rule it could not answer", () => {
    const result = buildResult(answers(), SHIPPED);

    for (const grant of result.grants) {
      if (grant.verdict !== "unclear") continue;
      expect(grant.rules.some((rule) => rule.outcome === "unknown")).toBe(true);
    }
  });
});
