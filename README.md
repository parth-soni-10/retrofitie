# RetrofitIE

An Irish home-retrofit planner. A homeowner answers twelve questions and gets
the SEAI grants they may qualify for, a typical cost per upgrade, the net cost
after grants, and an ordered plan: fabric first, heat pump last.

Free, anonymous, no account. No lead capture and no admin inbox.

## Requirements

- Node.js 20.9 or newer
- npm

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Routes

| Route | What it is |
|-------|------------|
| `/` | Landing page, method, catalogue, sources and FAQ |
| `/check` | The twelve-question wizard |
| `/check/result` | The plan, totals, checklist and share link. `noindex` |
| `/grants` | Every grant, scheme, loan and cost, grouped by type |
| `/grants/[grantId]` | One support: eligibility rules, plan position, cost and FAQs |
| `/privacy` | Privacy notice |
| `/terms` | Terms of use |
| `/disclaimer` | Figures, eligibility, BER, loan and contractor disclaimer |
| `/verify` | Development-only config workbench. Renders a 404 in production |

`/sitemap.xml` and `/robots.txt` are generated from `src/app/sitemap.ts` and
`src/app/robots.ts`.

## Scripts

| Script | What it does |
|--------|--------------|
| `npm run dev` | Development server |
| `npm run build` | Config check (warnings allowed), then production build |
| `npm run build:live` | Fetch every source live, then run the strict production build; fails instead of shipping stale rates |
| `npm run build:strict` | Config check that **fails** on unverified data, then build |
| `npm run start` | Serve a production build |
| `npm run lint` | ESLint (Next 16 no longer lints during `build`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright: wizard path, axe checks, grants, legal pages, sitemap |
| `npm run check:config` | Validate `/config`; warns about unverified entries |
| `npm run check:config:strict` | Same, but unverified entries are errors |
| `npm run check:sources` | Fetch every source live and compare it with its snapshot; a rate-limited cache fallback is marked CACHED and fails |
| `npm run verify:worksheet` | Regenerate `VERIFY_WORKSHEET.md` from the config |

Run `npx playwright install chromium` once on a new machine before the e2e
suite.

## Cloudflare deployment

The app builds for Cloudflare Workers with OpenNext. `freebuff.open-next.config.ts`
and `freebuff.wrangler.jsonc` hold the adapter and local Worker configuration.
Set `NEXT_PUBLIC_SITE_URL` to the target https origin before building, because
canonical URLs, the sitemap and structured data are generated at build time. For
production, verify `/config` and build with `npm run build:live`, which fetches
every source live before the strict build.

## Config is the product

All grant logic and money lives in `/config`. No amounts, thresholds or
eligibility rules are allowed in components or functions.

| File | Holds |
|------|-------|
| `config/grants.json` | Every grant, scheme, loan and cost-only item |
| `config/costs.json` | Typical installed cost median or range per measure, per home type |
| `config/eligibility.json` | Rule sets referenced by `grants[].eligibility.ruleSetId` |
| `config/stacking.json` | Combined caps and stacking questions between grants |
| `config/plan.json` | Plan order, conditional routes and works-to-grants mapping |
| `config/meta.json` | Last verified date, source list and disclaimer version |

Every entry carries `sourceUrl`, `lastVerified` and `status`. An entry with
`status: "NEEDS_VERIFICATION"` is never displayed as a number. The UI shows
*"Grant amount being updated, check SEAI"* and leaves it out of totals.

The site header carries a global freshness indicator from `meta.lastVerified`.
It shows the exact check date, then the age after the page loads. It changes to
`refresh due` once the date is more than 90 days old, the same limit the config
gate enforces.

### Updating a grant amount

1. Check the figure on SEAI (or Citizens Information / gov.ie) and copy the URL.
2. Edit `config/grants.json`: set `amountEur`, `amountType`, `unit`, `sourceUrl`.
3. Set `lastVerified` to today, in `YYYY-MM-DD`.
4. Change `status` to `"VERIFIED"`.
5. If the eligibility conditions changed, update `config/eligibility.json` too.
6. Run `npm run check:config`.
7. Bump `configVersion` in `config/meta.json`.

The source pages, grant names and plan position feed the public `/grants` pages
automatically. There is no second content file to update.

### The production gate

`npm run check:config` fails on:

- malformed JSON, or a value the Zod schema rejects
- duplicate ids, or a grant pointing at a rule set that does not exist
- `status: "VERIFIED"` with a null amount, or with no source URL or quote
- a `lastVerified` more than **90 days** old, or in the future

It additionally fails on unverified entries when run with `--strict` /
`STRICT_CONFIG=1`.

**For the Cloudflare production build:** set `STRICT_CONFIG=1` and use
`npm run build:live`. It fetches every source live, then runs the strict config
check and build, so neither a stale rate nor an unverified entry can ship. Until
the config is filled in, that build is supposed to fail. That is the point of
the gate.

### Verifying figures

Run `npm run dev` and open `/verify` for the development-only workbench: every
null figure with its source, a quote field, the last-change diff and a one-click
status flip. Each save appends a line to `config/changelog.jsonl`, so the next
person can see what moved and when.

`npm run check:sources` opens every source URL in headless Chromium, hashes the
visible text and compares it with `config/source-snapshots.json`. PDFs are
downloaded, hashed from their raw bytes so the result does not depend on the
local `pdftotext` build, and read with `pdftotext` for the quote checks. It also
checks that every number in each stored `sourceQuote` appears in the fetched
text; a missing number is a hard failure, so a hand-edited figure cannot pass as
sourced data. A change is a prompt to re-check the figure; nothing is edited
automatically.
Live is the default. A normal check never starts from the cache; it fetches every
source and fails if one cannot be read live. Fresh text is written to
`.cache/sources`. If a live request is rate limited, a cached copy less than
seven days old may be used only so the output still shows what was compared.
Each such source is labelled CACHED, its quote check is skipped, and the run
exits non-zero, so old text can never pass as a live check. After reviewing the
page, `npm run check:sources -- --accept` records the new content. It refuses a
cached copy.

The check runs at build and CI time, not in the browser when someone uses the
planner. SEAI sits behind a Cloudflare bot challenge and rate-limits repeated
automated requests; a request-time fetch would fail for users and could get the
site blocked. The supported way around that is a fresh GitHub-hosted runner:
`npm run build:live` fetches every source live before every CI build, and the
daily source-drift job does the same. Both fail rather than ship a stale rate.
A developer IP can hit SEAI's limit. The check then labels the affected sources
CACHED and fails; run it again when the limit clears. A cached run is never a
pass. PDF extraction needs `pdftotext` from poppler
(`sudo apt-get install poppler-utils` on Ubuntu).

`npm run verify:worksheet` writes `VERIFY_WORKSHEET.md`: every null value, its
verifier note and the source page beside it. It is generated from the config, so
regenerate it after edits rather than editing the file by hand.

`VERIFY_FINDINGS.md` records what the sources currently say, including the
grant amounts that vary by home type, and why the remaining entries cannot be
filled without a schema change.

When SEAI publishes a different amount for each home type, the grant stores the
figures in `amountByHomeType` and leaves `amountEur` null. The grant page shows
the full table and the totals use the selected house type.

When the amount depends on a route the survey cannot choose, such as internal
or external wall insulation, the grant stores a `[low, high]` pair per home type
in `amountRangeByHomeType` and leaves `amountByHomeType` null. The page shows
the range for the selected house type and the overall range in lists.
`check:config` rejects an entry that has both a single amount and a range.
Grant amounts are `fixed` or `cap`; a cap is shown as Up to and is never
deducted from a total. Cost selection uses `medianByHomeType` when present, and
otherwise a complete `costRangeEur`; a median is never padded into a zero-width
range. The wall entry is the one range because its two published medians are
route endpoints.

## Grants pages

`/grants` and `/grants/[grantId]` are generated from `/config`. The list groups
entries by `kind`. Each detail page contains:

- the checked figure, or an explicit pending state, with source and date
- the eligibility summary and every rule the planner applies
- whether each threshold is verified, using the same config as the result page
- the step number in `plan.json`, with the step before and after
- a verified cost table by house type, when one exists
- generated FAQs, a source block and links to related supports
- `WebPage`, `FAQPage` and `BreadcrumbList` JSON-LD

`generateStaticParams` returns every grant id, so the pages are prerendered at
build time. An unknown id calls `notFound()`. Adding a grant to
`config/grants.json` adds its page, sitemap entry and structured data without a
new route file.

Amounts follow one rule: a number appears only when the entry is `VERIFIED` and
has a source, a quote and a date. `grantAmountLabel` formats fixed and capped
euro amounts, and `VerifiedFigure` renders that checked label.

## Search and structured data

- `metadataBase` and canonical URLs come from `NEXT_PUBLIC_SITE_URL`.
- `sitemap.ts` includes the home page, `/check`, `/grants`, every grant page and
  the three legal pages.
- `robots.ts` disallows `/check/result` and `/verify`. The result page also
  sets `robots: { index: false }`.
- JSON-LD is rendered server-side by `src/components/structured-data.tsx`:
  `WebSite` and `Organization` in the root layout, `CollectionPage` and
  `ItemList` on `/grants`, and `WebPage`, `FAQPage` and `BreadcrumbList` on a
  grant page. The home page publishes its visible FAQ as `FAQPage`.
- Set `NEXT_PUBLIC_SITE_URL` to the exact public origin. Do not include a path.

`src/app/opengraph-image.png` is the 1200 by 630 share image, using the same
thermal palette as the site. It is a static asset so the Worker does not need
the dynamic image runtime. A page that sets its own `openGraph` object replaces
the layout's instead of merging with it, so it must include `OG_IMAGE` from
`src/lib/site.ts` to keep the image. `/`, `/grants` and every grant page do.

## Measurement

This build does not load a third-party analytics script and sets no analytics
cookies. Questionnaire answers and share-link fragments stay in the browser.
If aggregate funnel measurement is added later, choose a provider that works on
Cloudflare, update the privacy notice and rebuild.

## Legal pages and data

`/privacy`, `/terms` and `/disclaimer` are plain-English notices. They describe
the data flows that exist in the code: local storage for the questionnaire, the
URL fragment for share links, and Cloudflare hosting.

Every page shows the `disclaimerVersion` from `config/meta.json`. Before launch:

1. Confirm `contactEmail` in `config/meta.json`. Every page uses it for data
   protection and legal contact.
2. Bump `disclaimerVersion` and `configVersion` when the wording or figures
   change.

The footer repeats the short disclaimer on every page. `DISCLAIMER` lives in
`src/lib/site.ts` and should not be reworded without a version bump.

## Accessibility

- A skip link is the first focusable item.
- Focus is visible on every control, with a 2px heat outline.
- Native `<details>` powers the FAQ lists, so they work without JavaScript.
- `prefers-reduced-motion` disables the heat animation and smooth scrolling.
- The print stylesheet removes the chrome and keeps sections from splitting.
- Playwright runs axe on the landing page, the wizard, the result page, the
  grants list, a grant detail page, privacy, terms and disclaimer. A serious or
  critical violation fails the suite.

The dark palette is part of the product. Any light theme means re-checking every
contrast pair, not inverting the colours.

## Design system

- Tokens live in `src/app/globals.css` under `@theme` (Tailwind v4, CSS-first).
- Near-black ground (`--color-ground`), thermal orange for action
  (`--color-heat`), cyan for the sealed state (`--color-cold`). Every text
  pairing used clears WCAG AA.
- No cards, rounded corners, shadows or blurred surfaces. Group with hairlines,
  a rail and column alignment.
- Primitives live in `src/components/ui` and are vendored shadcn-style, not
  generated by the CLI.
- `src/components/verified-figure.tsx` is the only component allowed to render
  a euro figure. It always renders the source and the verification date.
- No em or en dashes in visible copy.

## Project structure

```
src/app          routes, metadata files, server actions
src/components   page components and UI primitives
src/lib/config   schemas and the single config loader
src/lib/engine   eligibility, plan, costs, totals
config           the product data and its provenance
e2e              Playwright: plan path, accessibility, public pages
scripts          config gate and source snapshot check
```

## Phase status

- **Phase 1 — done.** Scaffold, config + schemas, config gate, design system,
  landing page, placeholder `/check`.
- **Phase 2 — done.** Questionnaire wizard, Zod validation, localStorage resume.
- **Phase 3 — done.** Results engine + Vitest, results page, print stylesheet.
- **Phase 4 — removed.** Quote requests, lead storage, email notifications and
  the admin inbox were removed. The product is the anonymous checker and plan.
- **Phase 5 — done.** `/grants` index and detail pages, privacy, terms and
  disclaimer, sitemap, robots, JSON-LD, accessible navigation, structured data
  tests and this README.

## Monthly maintenance checklist

1. Open each URL in `config/meta.json → sources`.
2. Check every grant, threshold and cost figure against them.
3. Update `lastVerified` on anything that changed.
4. Update `lastVerified` in `config/meta.json`.
5. Run `npm run check:config` and fix what it reports.
6. Run `npm run typecheck`, `npm test` and `npm run test:e2e`.
7. Deploy.

See `TODO_VERIFY.md` for every value still missing.
