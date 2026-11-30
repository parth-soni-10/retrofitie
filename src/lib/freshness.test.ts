import { describe, expect, it } from "vitest";
import {
  MAX_DATA_AGE_DAYS,
  daysSinceIsoDate,
  freshnessLabel,
  freshnessState,
} from "./freshness";

const NOW = new Date("2026-11-30T12:00:00Z");

describe("daysSinceIsoDate", () => {
  it("counts whole UTC days", () => {
    expect(daysSinceIsoDate("2026-11-30", NOW)).toBe(0);
    expect(daysSinceIsoDate("2026-11-29", NOW)).toBe(1);
    expect(daysSinceIsoDate("2026-09-01", NOW)).toBe(90);
  });

  it("treats a future date as zero days old", () => {
    expect(daysSinceIsoDate("2026-12-01", NOW)).toBe(0);
  });

  it("returns null for an unusable date", () => {
    expect(daysSinceIsoDate("not-a-date", NOW)).toBeNull();
  });
});

describe("freshnessState", () => {
  it("stays current through the 90 day limit", () => {
    expect(freshnessState(0)).toBe("current");
    expect(freshnessState(MAX_DATA_AGE_DAYS)).toBe("current");
  });

  it("is overdue one day past the limit", () => {
    expect(freshnessState(MAX_DATA_AGE_DAYS + 1)).toBe("overdue");
  });

  it("is unknown without a usable date", () => {
    expect(freshnessState(null)).toBe("unknown");
  });
});

describe("freshnessLabel", () => {
  it("describes today, yesterday and older dates", () => {
    expect(freshnessLabel(0)).toBe("today");
    expect(freshnessLabel(1)).toBe("1 day ago");
    expect(freshnessLabel(12)).toBe("12 days ago");
    expect(freshnessLabel(null)).toBeNull();
  });
});
