import { createHash } from "node:crypto";

/**
 * Source drift helpers.
 *
 * The watch compares the text a reader would see on a source page against the
 * last text we recorded, and flags any difference. It never writes a figure:
 * the snapshot file is the only thing it updates, and only when a human runs
 * --accept after reading the changed page.
 */

export type SourceSnapshot = {
  url: string;
  /** SHA-256 of the normalised page text. */
  hash: string;
  /** ISO date the content was captured. */
  checkedAt: string;
};

export type SnapshotFile = {
  version: 1;
  sources: SourceSnapshot[];
};

export type SourceState = "new" | "unchanged" | "changed" | "unreachable";

export type SourceCheck = {
  url: string;
  state: SourceState;
  hash: string | null;
  previous: SourceSnapshot | null;
  error?: string;
};

/** The cache is a diagnostic aid after a rate-limited fetch, never a pass. */
export const SOURCE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function isRateLimitError(error: string | undefined): boolean {
  return /\b429\b|rate[\s-]?limit(?:ed)?|error 1015|access denied/i.test(
    error ?? "",
  );
}

/** A cache entry is usable only with a real timestamp no more than seven days old. */
export function isCacheFresh(checkedAt: string, now = Date.now()): boolean {
  const captured = Date.parse(checkedAt);
  if (!Number.isFinite(captured)) return false;
  const age = now - captured;
  return age >= 0 && age <= SOURCE_CACHE_TTL_MS;
}

export type CachedSource = {
  url: string;
  checkedAt: string;
  text: string;
};

/**
 * Validate a parsed cache file. An invalid or future timestamp makes the whole
 * entry unusable; it must never be treated as a fresh copy.
 */
export function parseCachedSource(
  value: unknown,
  url: string,
  now = Date.now(),
): CachedSource | null {
  if (typeof value !== "object" || value === null) return null;

  const source = value as {
    url?: unknown;
    checkedAt?: unknown;
    text?: unknown;
  };
  const { checkedAt, text } = source;

  if (
    source.url !== url ||
    typeof checkedAt !== "string" ||
    typeof text !== "string" ||
    text.trim().length === 0 ||
    !isCacheFresh(checkedAt, now)
  ) {
    return null;
  }

  return { url, checkedAt, text };
}

/**
 * The browser gives us innerText, which already has one line per block, so all
 * that is left is to flatten runs of whitespace. Layout differences then cannot
 * masquerade as a change in wording.
 */
export function normaliseText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function hashContent(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function classifySource(
  previous: SourceSnapshot | null,
  hash: string | null,
): SourceState {
  if (hash === null) return "unreachable";
  if (!previous) return "new";
  return previous.hash === hash ? "unchanged" : "changed";
}

/**
 * The snapshot file after a run: fresh hashes for everything that answered,
 * the previous snapshot kept for anything that did not, and no entries for
 * sources the config no longer references.
 */
export function nextSnapshots(
  results: readonly { url: string; hash: string | null }[],
  previous: SnapshotFile,
  checkedAt: string,
): SourceSnapshot[] {
  const existing = new Map(previous.sources.map((item) => [item.url, item]));
  const next: SourceSnapshot[] = [];

  for (const result of results) {
    if (result.hash !== null) {
      next.push({ url: result.url, hash: result.hash, checkedAt });
      continue;
    }

    const kept = existing.get(result.url);
    if (kept) next.push(kept);
  }

  return next.sort((a, b) => a.url.localeCompare(b.url));
}
