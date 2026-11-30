import { describe, expect, it } from "vitest";
import { planFile, wallRouteMismatch } from "./schema";

const WALL_PLAN = {
  works: { walls: ["wall_cavity"] },
  alwaysInclude: [],
  steps: [{ grantId: "wall_cavity", order: 1 }],
};

describe("planFile", () => {
  it("accepts a step with no condition", () => {
    expect(planFile.safeParse(WALL_PLAN).success).toBe(true);
  });

  it("accepts a wall-type route", () => {
    const parsed = planFile.safeParse({
      ...WALL_PLAN,
      steps: [
        {
          grantId: "wall_cavity",
          order: 1,
          when: { wallType: ["cavity", "timber_frame"] },
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });

  it("does not accept a heating-fuel condition", () => {
    // Fuel fit lives in eligibility.json. A duplicate here could drift and
    // hide a step that eligibility has not ruled out.
    const parsed = planFile.safeParse({
      ...WALL_PLAN,
      steps: [
        {
          grantId: "boiler_scrappage",
          order: 1,
          when: { heatingFuel: ["oil", "gas"] },
        },
      ],
    });

    expect(parsed.success).toBe(false);
  });
});

describe("wallRouteMismatch", () => {
  it("accepts a route that matches the eligibility rule", () => {
    expect(
      wallRouteMismatch(["cavity", "timber_frame"], ["cavity", "timber_frame"]),
    ).toBeNull();
  });

  it("accepts a single eligibility value", () => {
    expect(wallRouteMismatch(["cavity"], "cavity")).toBeNull();
  });

  it("flags a route that leaves out an eligible wall type", () => {
    expect(wallRouteMismatch(["cavity"], ["cavity", "timber_frame"])).toContain(
      'does not route "timber_frame"',
    );
  });

  it("flags a route that adds a wall type eligibility does not allow", () => {
    expect(wallRouteMismatch(["cavity", "solid"], ["cavity"])).toContain(
      'routes "solid" that eligibility does not allow',
    );
  });

  it("does not compare a rule whose value is still null", () => {
    expect(wallRouteMismatch(["cavity"], null)).toBeNull();
  });
});
