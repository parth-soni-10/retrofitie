import { describe, expect, it } from "vitest";
import {
  classifySource,
  hashContent,
  isCacheFresh,
  isRateLimitError,
  nextSnapshots,
  normaliseText,
  parseCachedSource,
  SOURCE_CACHE_TTL_MS,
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

describe("isRateLimitError", () => {
  it.each([
    "HTTP 429 rate limit",
    "HTTP 429 for the PDF",
    "the site's rate limit page was served",
    "the site was rate-limited",
    "Cloudflare error 1015",
    "Access denied",
  ])("recognises %s", (error) => {
    expect(isRateLimitError(error)).toBe(true);
  });

  it("does not treat other failures as rate limits", () => {
    expect(isRateLimitError(undefined)).toBe(false);
    expect(isRateLimitError("HTTP 503 for the PDF")).toBe(false);
    expect(isRateLimitError("the site's bot challenge did not clear")).toBe(
      false,
    );
    expect(isRateLimitError("net::ERR_CONNECTION_RESET")).toBe(false);
  });
});

describe("isCacheFresh", () => {
  const now = Date.parse("2026-11-30T12:00:00.000Z");
  const ago = (milliseconds: number) =>
    new Date(now - milliseconds).toISOString();

  it("accepts a copy inside seven days", () => {
    expect(isCacheFresh(ago(6 * 24 * 60 * 60 * 1000), now)).toBe(true);
  });

  it("accepts a copy at exactly seven days", () => {
    expect(isCacheFresh(ago(SOURCE_CACHE_TTL_MS), now)).toBe(true);
  });

  it("rejects a copy older than seven days", () => {
    expect(isCacheFresh(ago(SOURCE_CACHE_TTL_MS + 1), now)).toBe(false);
  });

  it("rejects an invalid or future timestamp", () => {
    expect(isCacheFresh("not a date", now)).toBe(false);
    expect(isCacheFresh(new Date(now + 1_000).toISOString(), now)).toBe(false);
  });
});

describe("parseCachedSource", () => {
  const now = Date.parse("2026-11-30T12:00:00.000Z");
  const url = "https://example.ie/grants";
  const cached = {
    url,
    checkedAt: new Date(now - 1_000).toISOString(),
    text: "Grant page text",
  };

  it("accepts a fresh entry for the requested URL", () => {
    expect(parseCachedSource(cached, url, now)).toEqual(cached);
  });

  it("rejects an entry with an invalid checkedAt timestamp", () => {
    expect(
      parseCachedSource({ ...cached, checkedAt: "not a date" }, url, now),
    ).toBeNull();
  });

  it("rejects a freshly written entry with a future timestamp", () => {
    expect(
      parseCachedSource(
        { ...cached, checkedAt: new Date(now + 1_000).toISOString() },
        url,
        now,
      ),
    ).toBeNull();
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
