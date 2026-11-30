# RetrofitIE

An Irish home-retrofit planner. A homeowner answers twelve questions and gets
the SEAI grants they may qualify for, a typical cost per upgrade, the net cost
after grants, and an ordered plan: fabric first, heat pump last.

Free, anonymous, no account. Built to generate qualified contractor leads later.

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
| `/check/result` | The plan, totals, checklist and quote request. `noindex` |
| `/grants` | Every grant, scheme, loan and cost, grouped by type |
| `/grants/[grantId]` | One support: eligibility rules, plan position, cost and FAQs |
| `/privacy` | Privacy notice, draft for legal review |
| `/terms` | Terms of use, draft for legal review |
| `/disclaimer` | Figures, eligibility, BER, loan and contractor disclaimer |
| `/admin` | Authenticated lead inbox. `noindex` and disallowed in robots |
| `/admin/login` | Magic-link sign-in or missing-setup state |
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
| `config/meta.json` | Last verified date, source list, disclaimer version, retention |

Every entry carries `sourceUrl`, `lastVerified` and `status`. An entry with
`status: "NEEDS_VERIFICATION"` is never displayed as a number. The UI shows
*"Grant amount being updated, check SEAI"* and leaves it out of totals.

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
downloaded and read with `pdftotext` from poppler. It also checks that every
number in each stored `sourceQuote` appears in the fetched text; a missing
number is a hard failure, so a hand-edited figure cannot pass as sourced data.
A change is a prompt to re-check the figure; nothing is edited automatically.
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
- `robots.ts` disallows `/admin`, `/check/result` and `/verify`. The result page
  also sets `robots: { index: false }`.
- JSON-LD is rendered server-side by `src/components/structured-data.tsx`:
  `WebSite` and `Organization` in the root layout, `CollectionPage` and
  `ItemList` on `/grants`, and `WebPage`, `FAQPage` and `BreadcrumbList` on a
  grant page. The home page publishes its visible FAQ as `FAQPage`.
- Set `NEXT_PUBLIC_SITE_URL` to the exact public origin. Do not include a path.

`src/app/opengraph-image.tsx` generates the 1200 by 630 share image from the
same thermal palette as the site. A page that sets its own `openGraph` object
replaces the layout's instead of merging with it, so it must include `OG_IMAGE`
from `src/lib/site.ts` to keep the image. `/`, `/grants` and every grant page do.

## Measurement

This build does not load a third-party analytics script and sets no analytics
cookies. Questionnaire answers and share-link fragments stay in the browser.
If aggregate funnel measurement is added later, choose a provider that works on
Cloudflare, update the privacy notice and rebuild.

## Quote requests and admin

Phase 4 is implemented and the Supabase project, both migrations and the admin
path are configured. A Resend key is still required to send notification email.
With no configuration the result page shows a setup state instead of a form, and
`/admin/login` shows the missing environment variables.

### 1. Supabase

1. Create a Supabase project. This workspace uses a dedicated `retrofitie`
   project in `eu-west-1`.
2. Apply `supabase/migrations/20261130000000_phase4_quotes.sql` and
   `supabase/migrations/20261130000001_lead_retention.sql`. Either paste each
   one into the SQL editor or use the Supabase CLI. The first creates
   `public.leads`, a `created_at` index for the admin list and an `updated_at`
   trigger. The second adds the daily `purge-expired-leads` job and its
   count-only log.
3. The table has RLS enabled and no anon or authenticated policies. Only the
   service role can read or write it, and that key is used only in server-only
   modules. Never give it a `NEXT_PUBLIC_` name.
4. Enable Email auth in Supabase Auth. Add these redirect URLs:
   `http://localhost:3000/admin/auth/callback`,
   `http://127.0.0.1:3000/admin/auth/callback`,
   `https://retrofitie-hhevi6-preview.freebuff.site/admin/auth/callback` and
   `https://retrofitie-hhevi6.freebuff.site/admin/auth/callback`.
5. Set `ADMIN_EMAIL` to the mailbox that may read leads. The first magic-link
   sign-in creates that Supabase user; the app checks the email against the
   allowlist on every request.

In this workspace, the project is created, both migrations are applied, the
`purge-expired-leads` job is active at 03:15 UTC, and the admin inbox has been
exercised with a disposable request. The anon key gets HTTP 401 on `leads`; the
table has RLS on and no anon or authenticated policies. Resend is not
configured, so notification is skipped and the stored request remains visible
in the inbox.

`src/proxy.ts` refreshes the Supabase session cookies on `/admin` requests, so
the admin session survives token rotation without a database lookup on every
page.

### 2. Resend

1. Verify a sending domain in Resend.
2. Set `RESEND_API_KEY` and `LEAD_FROM_EMAIL` (for example
   `RetrofitIE <leads@your-domain.ie>`).
3. Set `LEAD_NOTIFICATION_EMAIL` to the notification inbox. It falls back to
   `ADMIN_EMAIL` when empty.
4. A failed notification does not lose the lead: the row is stored first and is
   still visible in `/admin`.

### 3. Environment

Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_EMAIL=
RESEND_API_KEY=
LEAD_FROM_EMAIL=
LEAD_NOTIFICATION_EMAIL=
```

`NEXT_PUBLIC_SITE_URL` must be the exact origin used in the magic link, the
canonical tags and the sitemap. In production set it to the public https origin.

The result page resolves the quote setup state during a build, not on each
request. A production build therefore needs `SUPABASE_URL`,
`SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in the build environment
(`.env.production.local`, which is gitignored) as well as in the hosted runtime
secrets. A build without them keeps the setup state even when the runtime
secrets exist, so rebuild after adding the Supabase values.

### 4. Check it locally

1. Submit the result-page form with a real email and county.
2. Confirm the row in `/admin`, and the notification email.
3. Sign out, then open `/admin` in a private window. It should redirect to
   `/admin/login`.
4. Use the magic link and confirm only `ADMIN_EMAIL` reaches the inbox.

The lead table stores the contact details, the full answers, the consent wording
and a snapshot of the plan and figures at the time of the request. The
`retentionMonths` value in `config/meta.json` is 12. The migration
`supabase/migrations/20261130000001_lead_retention.sql` adds the daily
`purge-expired-leads` pg_cron job and its count-only log. It is applied in the
current project; the job is active at 03:15 UTC and the function was tested
against a disposable aged request. Contractor distribution is still manual:
`/admin` reviews requests and records a status. The consent wording in
`src/lib/leads/schema.ts` still needs a solicitor's review.

## Legal pages and data

`/privacy`, `/terms` and `/disclaimer` are plain-English drafts. They describe
the data flows that exist in the code: local storage for the questionnaire, the
URL fragment for share links, Supabase for quote requests, Resend for the
notification, Cloudflare hosting, magic-link admin sessions, and the contractor
sharing consent.

They are **not** final legal wording. Every page carries a "Draft for legal
review" banner and the `disclaimerVersion` from `config/meta.json`. Before
launch:

1. Set `contactEmail` in `config/meta.json`. Until it is set, the pages say the
   address is not published.
2. Have a solicitor review the three pages and the quote consent wording.
3. The retention migration is applied and its job was tested against a
   disposable request. Re-check the job when the project moves.
4. Bump `disclaimerVersion` and `configVersion` when the wording or figures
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
src/lib/leads    quote schema, snapshot, storage, notification
src/lib/supabase clients, env checks, session helpers
config           the product data and its provenance
supabase         SQL migrations
e2e              Playwright: plan path, accessibility, public pages
scripts          config gate and source snapshot check
```

## Phase status

- **Phase 1 — done.** Scaffold, config + schemas, config gate, design system,
  landing page, placeholder `/check`.
- **Phase 2 — done.** Questionnaire wizard, Zod validation, localStorage resume.
- **Phase 3 — done.** Results engine + Vitest, results page, print stylesheet.
- **Phase 4 — Supabase configured; Resend and magic-link sign-in pending.** The
  migrations, RLS, quote request and `/admin` gate are implemented and tested
  locally. Complete a real magic-link sign-in and add a Resend key before
  launch; see above.
- **Phase 5 — implemented, legal review pending.** `/grants` index and detail
  pages, privacy, terms and disclaimer, sitemap, robots, JSON-LD, accessible
  navigation, structured data tests and this README.

## Monthly maintenance checklist

1. Open each URL in `config/meta.json → sources`.
2. Check every grant, threshold and cost figure against them.
3. Update `lastVerified` on anything that changed.
4. Update `lastVerified` in `config/meta.json`.
5. Run `npm run check:config` and fix what it reports.
6. Run `npm run typecheck`, `npm test` and `npm run test:e2e`.
7. Deploy.

See `TODO_VERIFY.md` for every value still missing.
