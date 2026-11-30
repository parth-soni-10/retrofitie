import { describe, expect, it } from "vitest";
import { planFile } from "./schema";

const WALL_PLAN = {
  works: { walls: ["wall_cavity"] },
  alwaysInclude: [],
  steps: [{ grantId: "wall_cavity", order: 1 }],
};

describe("planFile", () => {
  it("accepts the wall step without a wall-type condition", () => {
    expect(planFile.safeParse(WALL_PLAN).success).toBe(true);
  });

  it("does not accept a wall-type condition", () => {
    // Wall-type fit lives in eligibility.json. If the plan could repeat it,
    // the two lists could drift and hide a wall step again.
    const parsed = planFile.safeParse({
      ...WALL_PLAN,
      steps: [
        {
          grantId: "wall_cavity",
          order: 1,
          when: { wallType: ["cavity"] },
        },
      ],
    });

    expect(parsed.success).toBe(false);
  });
});
