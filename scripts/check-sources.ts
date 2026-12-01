/**
 * Source drift watch.
 *
 * Fetches every source URL referenced by the config over HTTP, hashes the text
 * a reader would see and compares it with the last snapshot. Citizens
 * Information and the PDFs answer directly. SEAI's HTML pages are behind a
 * Cloudflare challenge, so those watches use the official SEAI PDFs that carry
 * the same figures and rules. No browser or third-party unlocker is used.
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
 * and the daily source-drift job use this default, and a 429 is never retried
 * in a tight loop.
 *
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
import { convert } from "html-to-text";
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

const CHALLENGE_TITLE =
  /just a moment|attention required|checking your browser/i;
const RATE_LIMIT_PAGE = /access denied|rate limited|error 1015/i;

const HOMEOWNER_GUIDE =
  "https://www.seai.ie/sites/default/files/publications/Homeowner-Application-Guide.pdf";
const SOLAR_PV_GUIDE =
  "https://www.seai.ie/sites/default/files/2026-10/Solar-PV-Scheme-Application-Guide.pdf";
const CITIZENS_INFORMATION_OSS =
  "https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade/";

/**
 * SEAI's public grant pages are protected by Cloudflare, but the official
 * application guides and the Citizens Information summary are not. Verify the
 * same figures and conditions against those documents instead of launching a
 * browser or paying an unlocker. The public sourceUrl kept in config remains
 * the page a reader should open.
 */
const SOURCE_MIRRORS: Readonly<Record<string, string>> = {
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant":
    SOLAR_PV_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors":
    HOMEOWNER_GUIDE,
  "https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades":
    CITIZENS_INFORMATION_OSS,
};

function mirrorUrl(url: string): string {
  return SOURCE_MIRRORS[url] ?? url;
}

const BROWSER_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-IE,en;q=0.9",
} as const;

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
 * Convert fetched HTML to the text a reader sees. Scripts and styles are
 * skipped, and the article body is preferred over the page shell so a cookie
 * banner or regional navigation cannot masquerade as source drift.
 * normaliseText flattens the remaining whitespace in the caller.
 */
function htmlToText(html: string): string {
  const article = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
  return convert(article, {
    wordwrap: false,
    selectors: [
      { selector: "script", format: "skip" },
      { selector: "style", format: "skip" },
      { selector: "noscript", format: "skip" },
      { selector: "svg", format: "skip" },
      // Citizens Information embeds hidden relevance scores that differ by IP.
      { selector: ".score", format: "skip" },
      { selector: '[style*="display:none"]', format: "skip" },
      { selector: '[style*="display: none"]', format: "skip" },
      { selector: "[hidden]", format: "skip" },
      { selector: "a", options: { ignoreHref: true } },
    ],
  });
}

function isChallengePage(html: string): boolean {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  return (
    CHALLENGE_TITLE.test(title) ||
    /enable javascript and cookies to continue/i.test(html)
  );
}

function isRateLimitPage(html: string): boolean {
  return RATE_LIMIT_PAGE.test(html);
}

async function fetchDirect(url: string): Promise<Response> {
  return fetch(url, {
    headers: BROWSER_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(45_000),
  });
}

/**
 * A PDF is fetched as bytes, then read with poppler's pdftotext. The drift hash
 * uses the raw bytes because pdftotext output differs between poppler builds;
 * the extracted text is still used for sourceQuote checks.
 */
async function readPdf(
  url: string,
): Promise<{ text: string | null; hash?: string; error?: string }> {
  // A 429 here is Cloudflare's rate limit, not a transient network blip.
  // Retrying in a loop only lengthens the block, so report it and let the
  // caller reuse a fresh cache copy only after a rate limit, or fail honestly.
  const response = await fetchDirect(url);

  if (!response.ok) {
    return { text: null, error: `HTTP ${response.status} for the PDF` };
  }

  const directory = mkdtempSync(path.join(tmpdir(), "retrofitie-source-"));
  const file = path.join(directory, "source.pdf");

  try {
    const body = Buffer.from(await response.arrayBuffer());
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
  url: string,
): Promise<{ text: string | null; error?: string }> {
  if (/\.pdf(?:$|\?)/i.test(url)) {
    return readPdf(url);
  }

  let directError = "the source did not answer";

  try {
    const response = await fetchDirect(url);

    if (response.status === 429) {
      return { text: null, error: "HTTP 429 rate limit" };
    }

    if (!response.ok) {
      directError = `HTTP ${response.status}`;
    } else {
      const html = await response.text();

      if (isRateLimitPage(html)) {
        return { text: null, error: "the site's rate limit page was served" };
      }
      if (!isChallengePage(html)) {
        const text = htmlToText(html).trim();
        if (text.length > 0) {
          return { text };
        }
        directError = "the page had no readable text";
      } else {
        directError = "the site's bot challenge did not clear";
      }
    }
  } catch (error) {
    directError = (error as Error).message.split("\n")[0];
  }

  return { text: null, error: directError };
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
async function readLiveOrCached(url: string): Promise<ReadResult> {
  const result = await readSource(url);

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

type CheckedSource = SourceCheck & { cachedAt?: string; via?: string };

function reportCheck(source: CheckedSource, entries: WatchedEntry[]) {
  const label = source.cachedAt ? "CACHED" : LABELS[source.state];
  console.log(`${label.padEnd(12)} ${source.url}`);

  if (source.via) {
    console.log(`             via ${source.via}`);
  }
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

  const checks: CheckedSource[] = [];
  const quoteProblems: Array<{
    url: string;
    entry: WatchedEntry;
    missing: string[];
  }> = [];
  const resultsByWatchUrl = new Map<string, Promise<ReadResult>>();

  const readOnce = (url: string): Promise<ReadResult> => {
    const existing = resultsByWatchUrl.get(url);
    if (existing) return existing;
    const pending = readLiveOrCached(url);
    resultsByWatchUrl.set(url, pending);
    return pending;
  };

  for (const url of urls) {
    const watchUrl = mirrorUrl(url);
    const quoteProblemsFor = (text: string | null) => {
      if (!text) return [];
      return (sources.get(url) ?? []).flatMap((entry) => {
        if (!entry.sourceQuote) return [];
        const missing = missingNumbers(text, entry.sourceQuote);
        return missing.length > 0 ? [{ url, entry, missing }] : [];
      });
    };

    let result = await readOnce(watchUrl);
    let problems = result.cachedAt ? [] : quoteProblemsFor(result.text);

    // A lazy table or a transient partial page gets one more chance before
    // it is reported as a real mismatch. Do not retry when the source has
    // already asked us to slow down, or when the result came from cache.
    if (
      problems.length > 0 &&
      !result.cachedAt &&
      !isRateLimitError(result.error) &&
      !/\.pdf(?:$|\?)/i.test(watchUrl)
    ) {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      result = await readLiveOrCached(watchUrl);
      resultsByWatchUrl.set(watchUrl, Promise.resolve(result));
      problems = result.cachedAt ? [] : quoteProblemsFor(result.text);
    }

    quoteProblems.push(...problems);
    const before = previous.sources.find((item) => item.url === url) ?? null;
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
      via: watchUrl === url ? undefined : watchUrl,
    });

    // A small gap between pages, so the watch behaves like a polite visitor.
    // Space requests out. SEAI starts returning Cloudflare 1015 after a
    // burst of automated page loads, and the wait is cheap next to a ban.
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }

  for (const check of checks) {
    reportCheck(check, sources.get(check.url) ?? []);
  }

  if (quoteProblems.length > 0) {
    console.log(
      "\nQUOTE MISMATCH: a stored quote contains a number the live source does not.",
    );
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
