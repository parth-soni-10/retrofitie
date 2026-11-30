import { describe, expect, it } from "vitest";
import {
  classifySource,
  hashContent,
  nextSnapshots,
  normaliseText,
  type SnapshotFile,
} from "./drift";

const PREVIOUS = {
  url: "https://example.ie/grants",
  hash: "old",
  checkedAt: "2026-11-01",
};

describe("normaliseText", () => {
  it("collapses runs of whitespace", () => {
    expect(normaliseText("Grants\n\n  A grant of\t€1,700\n")).toBe(
      "Grants A grant of €1,700",
    );
  });

  it("leaves the wording alone", () => {
    expect(normaliseText("Attic & walls, too.")).toBe("Attic & walls, too.");
  });
});

describe("hashContent", () => {
  it("is stable across whitespace changes", () => {
    expect(hashContent(normaliseText("one   two"))).toBe(
      hashContent(normaliseText("one\ntwo")),
    );
  });

  it("changes when a figure changes", () => {
    expect(hashContent("1,700")).not.toBe(hashContent("1,800"));
  });
});

describe("classifySource", () => {
  it("is new without a snapshot", () => {
    expect(classifySource(null, "hash")).toBe("new");
  });

  it("is unchanged when the hash matches", () => {
    expect(classifySource(PREVIOUS, PREVIOUS.hash)).toBe("unchanged");
  });

  it("is changed when the hash differs", () => {
    expect(classifySource(PREVIOUS, "new")).toBe("changed");
  });

  it("is unreachable when the page produced no hash", () => {
    expect(classifySource(PREVIOUS, null)).toBe("unreachable");
  });
});

describe("nextSnapshots", () => {
  const file: SnapshotFile = {
    version: 1,
    sources: [
      PREVIOUS,
      { url: "https://example.ie/gone", hash: "x", checkedAt: "2026-11-01" },
    ],
  };

  it("records fresh hashes and drops sources no longer watched", () => {
    const next = nextSnapshots(
      [{ url: PREVIOUS.url, hash: "updated" }],
      file,
      "2026-11-29",
    );

    expect(next).toEqual([
      { url: PREVIOUS.url, hash: "updated", checkedAt: "2026-11-29" },
    ]);
  });

  it("keeps the previous hash when a source cannot be reached", () => {
    const next = nextSnapshots(
      [{ url: PREVIOUS.url, hash: null }],
      file,
      "2026-11-29",
    );

    expect(next).toEqual([PREVIOUS]);
  });
});
