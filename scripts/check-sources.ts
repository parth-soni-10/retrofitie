/**
 * Source drift watch.
 *
 * Opens every source URL referenced by the config in a real headless browser,
 * hashes the text a reader would see and compares it with the last snapshot.
 * A browser is not optional: the Irish government sites put a Cloudflare bot
 * challenge in front of plain HTTP clients, so fetch() sees only the challenge
 * page.
 *
 * It never edits a figure. A change is a prompt for a human, and `--accept`
 * only records the current page text after that review.
 *
 *   npm run check:sources              compare, exit 1 on drift
 *   npm run check:sources -- --accept  record the current pages after review
 *
 * Needs Chromium: npx playwright install chromium
 * The scheduled run is .github/workflows/source-drift.yml.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import {
  berImpactFile,
  costsFile,
  eligibilityFile,
  grantsFile,
  stackingFile,
} from "../src/lib/config/schema";
import {
  classifySource,
  hashContent,
  nextSnapshots,
  normaliseText,
  type SnapshotFile,
  type SourceCheck,
  type SourceState,
} from "../src/lib/drift";

const configDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "config",
);

const snapshotPath = path.join(configDir, "source-snapshots.json");
const accept = process.argv.includes("--accept");
const today = new Date().toISOString().slice(0, 10);

const CHALLENGE_TITLE = /just a moment|attention required|checking your browser/i;

type WatchedEntry = { kind: string; id: string; lastVerified: string };

function loadJson<T>(
  file: string,
  schema: { parse: (value: unknown) => T },
): T {
  const raw = readFileSync(path.join(configDir, file), "utf8");
  return schema.parse(JSON.parse(raw));
}

/** Every watched URL, with the entries that point at it. */
function collectSources(): {
  sources: Map<string, WatchedEntry[]>;
  missing: string[];
} {
  const sources = new Map<string, WatchedEntry[]>();
  const missing: string[] = [];

  const add = (url: string | null, entry: WatchedEntry) => {
    if (!url) {
      missing.push(`${entry.kind}:${entry.id}`);
      return;
    }

    const list = sources.get(url) ?? [];
    list.push(entry);
    sources.set(url, list);
  };

  for (const entry of loadJson("grants.json", grantsFile)) {
    add(entry.sourceUrl, {
      kind: "grant",
      id: entry.id,
      lastVerified: entry.lastVerified,
    });
  }
  for (const entry of loadJson("costs.json", costsFile)) {
    add(entry.sourceUrl, {
      kind: "cost",
      id: entry.id,
      lastVerified: entry.lastVerified,
    });
  }
  for (const entry of loadJson("ber-impact.json", berImpactFile)) {
    add(entry.sourceUrl, {
      kind: "ber",
      id: entry.id,
      lastVerified: entry.lastVerified,
    });
  }
  for (const entry of loadJson("eligibility.json", eligibilityFile)) {
    add(entry.sourceUrl, {
      kind: "rule",
      id: entry.ruleSetId,
      lastVerified: entry.lastVerified,
    });
  }
  for (const entry of loadJson("stacking.json", stackingFile)) {
    add(entry.sourceUrl, {
      kind: "stacking",
      id: entry.id,
      lastVerified: entry.lastVerified,
    });
  }

  return { sources, missing };
}

function loadSnapshots(): SnapshotFile {
  let raw: string;
  try {
    raw = readFileSync(snapshotPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { version: 1, sources: [] };
    }
    throw error;
  }

  const parsed = JSON.parse(raw) as SnapshotFile;
  if (parsed.version !== 1 || !Array.isArray(parsed.sources)) {
    throw new Error(
      "source-snapshots.json is not a version 1 snapshot file. Delete it to start again.",
    );
  }

  return parsed;
}

/**
 * The page text, or an error. Cloudflare's interstitial replaces itself once
 * the challenge is solved, so give it a few seconds before giving up.
 */
async function readSource(
  browser: Browser,
  url: string,
): Promise<{ text: string | null; error?: string }> {
  const page = await browser.newPage({
    locale: "en-IE",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });

    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (!CHALLENGE_TITLE.test(await page.title())) break;
      await page.waitForTimeout(3_000);
    }

    if (CHALLENGE_TITLE.test(await page.title())) {
      return { text: null, error: "the site's bot challenge did not clear" };
    }

    const text = await page.evaluate(() => document.body?.innerText ?? "");
    if (text.trim().length === 0) {
      return { text: null, error: "the page had no readable text" };
    }

    return { text };
  } catch (error) {
    return {
      text: null,
      error: (error as Error).message.split("\n")[0],
    };
  } finally {
    await page.close();
  }
}

const LABELS: Record<SourceState, string> = {
  changed: "CHANGED",
  new: "NEW",
  unchanged: "OK",
  unreachable: "UNREACHABLE",
};

function reportCheck(source: SourceCheck, entries: WatchedEntry[]) {
  console.log(`${LABELS[source.state].padEnd(12)} ${source.url}`);

  if (source.previous) {
    console.log(`             captured ${source.previous.checkedAt}`);
  }
  if (source.error) {
    console.log(`             ${source.error}`);
  }
  if (entries.length > 0) {
    const ids = entries
      .slice(0, 4)
      .map((entry) => `${entry.kind}:${entry.id}`)
      .join(", ");
    const rest = entries.length > 4 ? `, +${entries.length - 4} more` : "";
    const dates = entries.map((entry) => entry.lastVerified).sort();
    console.log(
      `             ${entries.length} entries: ${ids}${rest} (last verified ${dates[0]})`,
    );
  }
}

async function main() {
  const { sources, missing } = collectSources();
  const previous = loadSnapshots();
  const urls = [...sources.keys()].sort();

  if (urls.length === 0) {
    console.log("No source URLs in the config. Nothing to watch.");
    return;
  }

  console.log(
    `\nSource watch\n\n${urls.length} unique URLs, ${previous.sources.length} snapshots held.\n`,
  );

  let browser: Browser;
  try {
    browser = await chromium.launch();
  } catch (error) {
    console.error(
      "Could not start Chromium. Run: npx playwright install chromium\n",
      (error as Error).message,
    );
    process.exitCode = 1;
    return;
  }

  const checks: SourceCheck[] = [];

  try {
    for (const url of urls) {
      const result = await readSource(browser, url);
      const before =
        previous.sources.find((item) => item.url === url) ?? null;
      const hash =
        result.text === null ? null : hashContent(normaliseText(result.text));

      checks.push({
        url,
        state: classifySource(before, hash),
        hash,
        previous: before,
        error: result.error,
      });

      // A small gap between pages, so the watch behaves like a polite visitor.
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  } finally {
    await browser.close();
  }

  for (const check of checks) {
    reportCheck(check, sources.get(check.url) ?? []);
  }

  const changed = checks.filter((check) => check.state === "changed");
  const unreachable = checks.filter((check) => check.state === "unreachable");
  const fresh = checks.filter((check) => check.state === "new");
  const current = new Set(urls);
  const stale = previous.sources.filter((item) => !current.has(item.url));

  if (missing.length > 0) {
    console.log(
      `\nNo source URL on ${missing.length} entries: ${missing.join(", ")}`,
    );
  }
  if (stale.length > 0) {
    console.log(
      `\n${stale.length} snapshots no longer reference a config source.`,
    );
  }

  if (accept) {
    if (unreachable.length > 0) {
      console.log(
        "\nRefusing to accept: at least one source could not be read, so its snapshot is unchanged.",
      );
      process.exitCode = 1;
      return;
    }

    const snapshots = nextSnapshots(checks, previous, today);
    writeFileSync(
      snapshotPath,
      `${JSON.stringify({ version: 1, sources: snapshots }, null, 2)}\n`,
      "utf8",
    );

    console.log(
      `\nRecorded ${snapshots.length} snapshots in config/source-snapshots.json. No figure was changed.`,
    );
    return;
  }

  if (changed.length > 0 || unreachable.length > 0) {
    console.log(
      "\nDrift needs a human. Open each changed page, update any figure that moved in config, then run:\n  npm run check:sources -- --accept",
    );
    process.exitCode = 1;
    return;
  }

  if (fresh.length > 0) {
    console.log(
      `\n${fresh.length} sources have no snapshot yet. Run npm run check:sources -- --accept to record the current pages.`,
    );
    return;
  }

  console.log("\nNo drift: every source matches its snapshot.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
