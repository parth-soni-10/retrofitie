import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * The workbench changelog.
 *
 * One JSON line per save, so the next person can see what moved and when. It
 * records a diff of the entry and the quote that was pasted, never a figure
 * that was not saved.
 */

export type Change = { field: string; from: string; to: string };

export type ChangeLogEntry = {
  at: string;
  entry: string;
  status: "NEEDS_VERIFICATION" | "VERIFIED";
  changes: Change[];
  quote: string;
};

const FILE = "changelog.jsonl";

function show(value: unknown): string {
  if (value === null || value === undefined) return "null";
  return JSON.stringify(value);
}

/** Every leaf that differs, as dotted paths. Arrays use their indexes. */
export function diffValues(
  before: unknown,
  after: unknown,
  pathPrefix = "",
): Change[] {
  if (Object.is(before, after)) return [];

  const bothObjects =
    typeof before === "object" &&
    before !== null &&
    typeof after === "object" &&
    after !== null &&
    Array.isArray(before) === Array.isArray(after);

  if (!bothObjects) {
    return [{ field: pathPrefix || "(entry)", from: show(before), to: show(after) }];
  }

  const keys = new Set([
    ...Object.keys(before as Record<string, unknown>),
    ...Object.keys(after as Record<string, unknown>),
  ]);

  return [...keys].flatMap((key) =>
    diffValues(
      (before as Record<string, unknown>)[key],
      (after as Record<string, unknown>)[key],
      pathPrefix ? `${pathPrefix}.${key}` : key,
    ),
  );
}

export async function readChangelog(dir: string): Promise<ChangeLogEntry[]> {
  let raw: string;
  try {
    raw = await readFile(path.join(dir, FILE), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const entries: ChangeLogEntry[] = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line) as ChangeLogEntry;
      if (!parsed.entry || !Array.isArray(parsed.changes)) continue;
      entries.push(parsed);
    } catch {
      // A corrupted line is skipped, not allowed to break the workbench.
    }
  }

  return entries;
}

export async function appendChange(
  dir: string,
  entry: ChangeLogEntry,
): Promise<void> {
  await appendFile(path.join(dir, FILE), `${JSON.stringify(entry)}\n`, "utf8");
}
