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
