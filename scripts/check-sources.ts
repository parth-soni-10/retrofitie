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
 *   npm run check:sources              fetch every source live
 *   npm run check:sources -- --accept  record the current pages after review
 *
 * Live is the default and a normal run never starts from the cache. If a live
 * fetch is rate limited, a copy less than seven days old may be used so the
 * output still shows what was compared. Every cached source is labelled CACHED
 * and the run fails, so old text can never pass as a live check. Every CI build
 * and the daily source-drift job use this default from a fresh runner IP, and a
 * 429 is never retried in a tight loop.
 *
 * Needs Chromium: npx playwright install chromium
 * Needs pdftotext: poppler-utils
 * The scheduled run is .github/workflows/source-drift.yml.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import {
  costsFile,
  eligibilityFile,
  grantsFile,
  stackingFile,
} from "../src/lib/config/schema";
import {
  classifySource,
  hashContent,
  isRateLimitError,
  nextSnapshots,
  normaliseText,
  parseCachedSource,
  type CachedSource,
  type SnapshotFile,
  type SourceCheck,
  type SourceState,
} from "../src/lib/drift";
import { missingNumbers } from "../src/lib/source-quote";

const configDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "config",
);

const snapshotPath = path.join(configDir, "source-snapshots.json");
const cacheDir = path.resolve(configDir, "..", ".cache", "sources");
const accept = process.argv.includes("--accept");
const today = new Date().toISOString().slice(0, 10);

const CHALLENGE_TITLE = /just a moment|attention required|checking your browser/i;
const RATE_LIMIT_TITLE = /access denied|rate limited|error 1015/i;

function cachePath(url: string): string {
  return path.join(
    cacheDir,
    `${createHash("sha256").update(url).digest("hex")}.json`,
  );
}

function readCache(url: string): CachedSource | null {
  try {
    const parsed: unknown = JSON.parse(readFileSync(cachePath(url), "utf8"));
    return parseCachedSource(parsed, url);
  } catch {
    return null;
  }
}

function writeCache(url: string, text: string): void {
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(
    cachePath(url),
    `${JSON.stringify({ url, checkedAt: new Date().toISOString(), text })}\n`,
    "utf8",
  );
}

type WatchedEntry = {
  kind: string;
  id: string;
  lastVerified: string;
  sourceQuote: string | null;
};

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
      sourceQuote: entry.sourceQuote,
    });

    if (entry.applicationNote) {
      add(entry.applicationNote.sourceUrl, {
        kind: "grant-note",
        id: `${entry.id}:application`,
        lastVerified: entry.applicationNote.lastVerified,
        sourceQuote: entry.applicationNote.sourceQuote,
      });
    }
  }
  for (const entry of loadJson("costs.json", costsFile)) {
    add(entry.sourceUrl, {
      kind: "cost",
      id: entry.id,
      lastVerified: entry.lastVerified,
      sourceQuote: entry.sourceQuote,
    });
  }
  for (const entry of loadJson("eligibility.json", eligibilityFile)) {
    add(entry.sourceUrl, {
      kind: "rule",
      id: entry.ruleSetId,
      lastVerified: entry.lastVerified,
      sourceQuote: entry.sourceQuote,
    });
  }
  for (const entry of loadJson("stacking.json", stackingFile)) {
    add(entry.sourceUrl, {
      kind: "stacking",
      id: entry.id,
      lastVerified: entry.lastVerified,
      sourceQuote: entry.sourceQuote,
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
/**
 * A PDF is fetched as bytes, then read with poppler's pdftotext. The drift hash
 * uses the raw bytes because pdftotext output differs between poppler builds;
 * the extracted text is still used for sourceQuote checks.
 */
async function readPdf(
  page: Page,
  url: string,
): Promise<{ text: string | null; hash?: string; error?: string }> {
  // A 429 here is Cloudflare's rate limit, not a transient network blip.
  // Retrying in a loop only lengthens the block, so report it and let the
  // caller reuse a fresh cache copy only after a rate limit, or fail honestly.
  const response = await page.request.get(url, { timeout: 45_000 });

  if (!response.ok()) {
    return { text: null, error: `HTTP ${response.status()} for the PDF` };
  }

  const directory = mkdtempSync(path.join(tmpdir(), "retrofitie-source-"));
  const file = path.join(directory, "source.pdf");

  try {
    const body = await response.body();
    writeFileSync(file, body);
    const hash = createHash("sha256").update(body).digest("hex");
    const text = execFileSync("pdftotext", ["-layout", file, "-"], {
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    });

    if (text.trim().length === 0) {
      return { text: null, error: "the PDF had no extractable text" };
    }

    return { text, hash };
  } catch (error) {
    return {
      text: null,
      error: `PDF text extraction failed: ${(error as Error).message.split("\n")[0]}`,
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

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
    if (/\.pdf(?:$|\?)/i.test(url)) {
      return await readPdf(page, url);
    }

    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45_000,
    });

    if (response?.status() === 429) {
      return { text: null, error: "HTTP 429 rate limit" };
    }

    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (!CHALLENGE_TITLE.test(await page.title())) break;
      await page.waitForTimeout(3_000);
    }

    if (CHALLENGE_TITLE.test(await page.title())) {
      return { text: null, error: "the site's bot challenge did not clear" };
    }
    if (RATE_LIMIT_TITLE.test(await page.title())) {
      return { text: null, error: "the site's rate limit page was served" };
    }

    // Several SEAI pages fill their grant tables after the first paint. Wait
    // for the document to settle, scroll the whole page, then read it twice so
    // a half-rendered table is never mistaken for a changed figure.
    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => undefined);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1_200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);

    let text = await page.evaluate(() => document.body?.innerText ?? "");
    if (text.trim().length < 1_000) {
      await page.waitForTimeout(3_000);
      text = await page.evaluate(() => document.body?.innerText ?? "");
    }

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

type ReadResult = {
  text: string | null;
  hash?: string;
  error?: string;
  cachedAt?: string;
};

/**
 * Fetch live. A rate-limited fetch may fall back to a fresh cache copy so the
 * output can still be compared, but the result is stamped as cached so the run
 * cannot pass silently on old text.
 */
async function readLiveOrCached(
  browser: Browser,
  url: string,
): Promise<ReadResult> {
  const result = await readSource(browser, url);

  if (!result.text && isRateLimitError(result.error)) {
    const cached = readCache(url);
    if (cached) {
      return { text: cached.text, cachedAt: cached.checkedAt };
    }
  }

  if (result.text) writeCache(url, result.text);
  return result;
}

const LABELS: Record<SourceState, string> = {
  changed: "CHANGED",
  new: "NEW",
  unchanged: "OK",
  unreachable: "UNREACHABLE",
};

type CheckedSource = SourceCheck & { cachedAt?: string };

function reportCheck(source: CheckedSource, entries: WatchedEntry[]) {
  const label = source.cachedAt ? "CACHED" : LABELS[source.state];
  console.log(`${label.padEnd(12)} ${source.url}`);

  if (source.previous) {
    console.log(`             captured ${source.previous.checkedAt}`);
  }
  if (source.cachedAt) {
    console.log(
      `             live fetch was rate limited; using cached copy from ${source.cachedAt}`,
    );
    console.log("             quote check skipped for the cached copy");
    if (source.state === "changed") {
      console.log(
        "             cached text differs from snapshot; live result may differ",
      );
    }
  } else if (source.error) {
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
  if (process.argv.includes("--cached")) {
    console.log(
      "--cached is no longer supported. The check always tries live and only uses a cached copy after a rate-limited fetch.",
    );
    process.exitCode = 1;
    return;
  }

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

  const checks: CheckedSource[] = [];
  const quoteProblems: Array<{
    url: string;
    entry: WatchedEntry;
    missing: string[];
  }> = [];

  try {
    for (const url of urls) {
      const quoteProblemsFor = (text: string | null) => {
        if (!text) return [];
        return (sources.get(url) ?? []).flatMap((entry) => {
          if (!entry.sourceQuote) return [];
          const missing = missingNumbers(text, entry.sourceQuote);
          return missing.length > 0 ? [{ url, entry, missing }] : [];
        });
      };

      let result = await readLiveOrCached(browser, url);
      let problems = result.cachedAt ? [] : quoteProblemsFor(result.text);

      // A lazy table or a transient partial page gets one more chance before
      // it is reported as a real mismatch. Do not retry when the source has
      // already asked us to slow down, or when the result came from cache.
      if (
        problems.length > 0 &&
        !result.cachedAt &&
        !isRateLimitError(result.error) &&
        !/\.pdf(?:$|\?)/i.test(url)
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        result = await readLiveOrCached(browser, url);
        problems = result.cachedAt ? [] : quoteProblemsFor(result.text);
      }

      quoteProblems.push(...problems);
      const before =
        previous.sources.find((item) => item.url === url) ?? null;
      const hash =
        result.hash ??
        (result.text === null ? null : hashContent(normaliseText(result.text)));

      checks.push({
        url,
        state: classifySource(before, hash),
        hash,
        previous: before,
        error: result.error,
        cachedAt: result.cachedAt,
      });

      // A small gap between pages, so the watch behaves like a polite visitor.
      // Space requests out. SEAI starts returning Cloudflare 1015 after a
      // burst of automated page loads, and the wait is cheap next to a ban.
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  } finally {
    await browser.close();
  }

  for (const check of checks) {
    reportCheck(check, sources.get(check.url) ?? []);
  }

  if (quoteProblems.length > 0) {
    console.log("\nQUOTE MISMATCH: a stored quote contains a number the live source does not.");
    for (const problem of quoteProblems) {
      console.log(
        `  ${problem.entry.kind}:${problem.entry.id} missing ${problem.missing.join(", ")} at ${problem.url}`,
      );
    }
  }

  const cached = checks.filter((check) => check.cachedAt);
  const changed = checks.filter(
    (check) => check.state === "changed" && !check.cachedAt,
  );
  const unreachable = checks.filter(
    (check) => check.state === "unreachable" && !check.cachedAt,
  );
  const fresh = checks.filter(
    (check) => check.state === "new" && !check.cachedAt,
  );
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
  if (cached.length > 0) {
    console.log(
      `\nCACHED DATA: ${cached.length} ${
        cached.length === 1 ? "source" : "sources"
      } used a seven-day cache after a rate-limited live fetch. This run is not a pass; re-run when the rate limit clears.`,
    );
  }

  if (accept) {
    if (
      unreachable.length > 0 ||
      quoteProblems.length > 0 ||
      cached.length > 0
    ) {
      console.log(
        "\nRefusing to accept: a source could not be read live, a quote does not match the live figures, or a cached copy was used.",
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

  if (
    changed.length > 0 ||
    unreachable.length > 0 ||
    quoteProblems.length > 0
  ) {
    console.log(
      "\nDrift needs a human. Open each changed page, update any figure that moved in config, then run:\n  npm run check:sources -- --accept",
    );
    process.exitCode = 1;
    return;
  }

  if (cached.length > 0) {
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
