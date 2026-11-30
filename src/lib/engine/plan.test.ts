import { describe, expect, it } from "vitest";
import type { PlanConfig } from "@/lib/config";
import { buildPlan } from "./plan";
import {
  answers,
  makeCost,
  makeData,
  makeGrant,
  results,
} from "./__fixtures";

const PLAN: PlanConfig = {
  works: {
    attic: ["attic"],
    walls: ["walls", "walls_topup"],
    heat_pump: ["heat_pump"],
  },
  alwaysInclude: ["ber"],
  steps: [
    { grantId: "ber", order: 1 },
    { grantId: "attic", order: 2 },
    { grantId: "walls", order: 3 },
    { grantId: "walls_topup", order: 4 },
    { grantId: "heat_pump", order: 5 },
  ],
};

const ALL_OK = results({
  ber: "eligible",
  attic: "eligible",
  walls: "eligible",
  walls_topup: "eligible",
  heat_pump: "eligible",
});

function data() {
  return makeData({
    grants: [
      makeGrant({ id: "ber", kind: "cost_only" }),
      makeGrant({ id: "attic" }),
      makeGrant({ id: "walls" }),
      makeGrant({ id: "walls_topup", standalone: false }),
      makeGrant({ id: "heat_pump" }),
    ],
    costs: [makeCost("attic", { semi_detached: [1200, 2400] })],
    plan: PLAN,
  });
}

describe("buildPlan", () => {
  it("includes the mandatory step even when nothing was selected", () => {
    const plan = buildPlan(data(), ALL_OK, answers({ intendedWorks: [] }));

    expect(plan.map((step) => step.grantId)).toEqual(["ber"]);
  });

  it("maps a selected work to every grant it covers", () => {
    const plan = buildPlan(data(), ALL_OK, answers({ intendedWorks: ["walls"] }));

    expect(plan.map((step) => step.grantId)).toEqual([
      "ber",
      "walls",
      "walls_topup",
    ]);
  });

  it("orders by building physics, not by what was ticked", () => {
    const plan = buildPlan(
      data(),
      ALL_OK,
      answers({ intendedWorks: ["heat_pump", "attic"] }),
    );

    expect(plan.map((step) => step.grantId)).toEqual([
      "ber",
      "attic",
      "heat_pump",
    ]);
  });

  it("takes every step when the household is not sure yet", () => {
    const plan = buildPlan(
      data(),
      ALL_OK,
      answers({ intendedWorks: ["not_sure"] }),
    );

    expect(plan).toHaveLength(5);
  });

  it("drops a step the household does not qualify for", () => {
    const plan = buildPlan(
      data(),
      results({ ber: "eligible", walls: "not_eligible", walls_topup: "eligible" }),
      answers({ intendedWorks: ["walls"] }),
    );

    expect(plan.map((step) => step.grantId)).toEqual(["ber", "walls_topup"]);
  });

  it("attaches the checked cost range for the home type", () => {
    const plan = buildPlan(data(), ALL_OK, answers({ intendedWorks: ["attic"] }));
    const attic = plan.find((step) => step.grantId === "attic");

    expect(attic?.cost).toEqual({
      status: "range",
      low: 1200,
      high: 2400,
      checked: "2026-11-29",
    });
  });

  it("leaves the cost pending when it has not been verified", () => {
    const plan = buildPlan(data(), ALL_OK, answers({ intendedWorks: ["walls"] }));
    const walls = plan.find((step) => step.grantId === "walls");

    expect(walls?.cost).toEqual({ status: "pending" });
  });

  it("ignores a work with no mapping", () => {
    const plan = buildPlan(data(), ALL_OK, answers({ intendedWorks: ["solar_pv"] }));

    expect(plan.map((step) => step.grantId)).toEqual(["ber"]);
  });
});

/** Three wall grants. Their wall-type fit comes from eligibility, not from here. */
const WALL_PLAN: PlanConfig = {
  works: { walls: ["wall_cavity", "wall_solid", "wall_topup"] },
  alwaysInclude: [],
  steps: [
    { grantId: "wall_cavity", order: 1 },
    { grantId: "wall_solid", order: 2 },
    {
      grantId: "wall_topup",
      order: 3,
      when: { previousGrants: ["wall_insulation"] },
    },
  ],
};

const WALL_RESULTS = results({
  wall_cavity: "eligible",
  wall_solid: "eligible",
  wall_topup: "eligible",
});

function wallData() {
  return makeData({
    grants: [
      makeGrant({ id: "wall_cavity" }),
      makeGrant({ id: "wall_solid" }),
      makeGrant({ id: "wall_topup", standalone: false }),
    ],
    plan: WALL_PLAN,
  });
}

/** Boiler scrappage rides with the heat pump, but only off a fossil-fuel boiler. */
const BOILER_PLAN: PlanConfig = {
  works: { heat_pump: ["heat_pump", "boiler_scrappage"] },
  alwaysInclude: [],
  steps: [
    { grantId: "heat_pump", order: 1 },
    {
      grantId: "boiler_scrappage",
      order: 2,
      when: { heatingFuel: ["oil", "gas", "solid_fuel"] },
    },
  ],
};

const BOILER_RESULTS = results({
  heat_pump: "eligible",
  boiler_scrappage: "eligible",
});

function boilerData() {
  return makeData({
    grants: [
      makeGrant({ id: "heat_pump" }),
      makeGrant({ id: "boiler_scrappage", standalone: false }),
    ],
    plan: BOILER_PLAN,
  });
}

describe("buildPlan boiler scrappage", () => {
  it.each(["oil", "gas", "solid_fuel"] as const)(
    "offers boiler scrappage for %s",
    (heatingFuel) => {
      const plan = buildPlan(
        boilerData(),
        BOILER_RESULTS,
        answers({ intendedWorks: ["heat_pump"], heatingFuel }),
      );

      expect(plan.map((step) => step.grantId)).toEqual([
        "heat_pump",
        "boiler_scrappage",
      ]);
    },
  );

  it.each(["electric", "heat_pump"] as const)(
    "hides boiler scrappage for %s",
    (heatingFuel) => {
      const plan = buildPlan(
        boilerData(),
        BOILER_RESULTS,
        answers({ intendedWorks: ["heat_pump"], heatingFuel }),
      );

      expect(plan.map((step) => step.grantId)).toEqual(["heat_pump"]);
    },
  );

  it.each([undefined, "not_sure"] as const)(
    "keeps boiler scrappage as a candidate when the fuel is %s",
    (heatingFuel) => {
      const plan = buildPlan(
        boilerData(),
        BOILER_RESULTS,
        answers({ intendedWorks: ["heat_pump"], heatingFuel }),
      );

      expect(plan.map((step) => step.grantId)).toEqual([
        "heat_pump",
        "boiler_scrappage",
      ]);
    },
  );
});

describe("buildPlan wall steps", () => {
  it("keeps both wall candidates for a cavity-walled house", () => {
    const plan = buildPlan(
      wallData(),
      WALL_RESULTS,
      answers({ intendedWorks: ["walls"], wallType: "cavity" }),
    );

    expect(plan.map((step) => step.grantId)).toEqual([
      "wall_cavity",
      "wall_solid",
    ]);
  });

  it("keeps the candidates for a timber-frame house", () => {
    const plan = buildPlan(
      wallData(),
      WALL_RESULTS,
      answers({ intendedWorks: ["walls"], wallType: "timber_frame" }),
    );

    expect(plan.map((step) => step.grantId)).toEqual([
      "wall_cavity",
      "wall_solid",
    ]);
  });

  it("drops a wall candidate the eligibility rules rule out", () => {
    const plan = buildPlan(
      wallData(),
      results({
        wall_cavity: "eligible",
        wall_solid: "not_eligible",
        wall_topup: "eligible",
      }),
      answers({ intendedWorks: ["walls"], wallType: "cavity" }),
    );

    expect(plan.map((step) => step.grantId)).toEqual(["wall_cavity"]);
  });

  it("adds the second measure only after a wall insulation grant", () => {
    const none = buildPlan(
      wallData(),
      WALL_RESULTS,
      answers({
        intendedWorks: ["walls"],
        wallType: "cavity",
        previousGrants: "none",
      }),
    );
    const prior = buildPlan(
      wallData(),
      WALL_RESULTS,
      answers({
        intendedWorks: ["walls"],
        wallType: "cavity",
        previousGrants: "wall_insulation",
      }),
    );

    expect(none.map((step) => step.grantId)).toEqual([
      "wall_cavity",
      "wall_solid",
    ]);
    expect(prior.map((step) => step.grantId)).toEqual([
      "wall_cavity",
      "wall_solid",
      "wall_topup",
    ]);
  });
});
