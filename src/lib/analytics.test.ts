import { describe, expect, it } from "vitest";
import { stripUrlFragment } from "./analytics";

describe("stripUrlFragment", () => {
  it("removes a share-link fragment from a page view", () => {
    expect(
      stripUrlFragment({
        type: "pageview",
        url: "https://retrofit.ie/check/result#plan=v1.c2VjcmV0",
      }),
    ).toEqual({
      type: "pageview",
      url: "https://retrofit.ie/check/result",
    });
  });

  it("leaves a URL without a fragment unchanged", () => {
    const event = {
      type: "pageview" as const,
      url: "https://retrofit.ie/check",
    };

    expect(stripUrlFragment(event)).toBe(event);
  });

  it("strips fragments from custom events too", () => {
    expect(
      stripUrlFragment({
        type: "event",
        url: "https://retrofit.ie/check/result#plan=v1.c2VjcmV0",
      }),
    ).toEqual({
      type: "event",
      url: "https://retrofit.ie/check/result",
    });
  });
});
