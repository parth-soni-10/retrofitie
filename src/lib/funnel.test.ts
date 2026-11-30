import { describe, expect, it } from "vitest";
import { funnelEventName } from "./funnel";

describe("funnelEventName", () => {
  it("carries the action and the step, and nothing else", () => {
    expect(funnelEventName("view", "fabric")).toBe("funnel_view_fabric");
    expect(funnelEventName("complete", "fabric")).toBe(
      "funnel_complete_fabric",
    );
    expect(funnelEventName("finish", "review")).toBe("funnel_finish_review");
  });
});
