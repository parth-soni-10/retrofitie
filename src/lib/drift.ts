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
