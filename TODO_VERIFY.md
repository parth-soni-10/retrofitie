# TODO_VERIFY

**30 November 2026: the config gate is closed.** `npm run check:config:strict`
exits 0 with 0 entries still `NEEDS_VERIFICATION`. Every published amount,
threshold and cost figure has a source and a date.

The remaining work is launch work, not missing config data.

---

## What was closed

- All 15 grant entries are `VERIFIED`. Wall insulation, the second wall
  measure, ventilation, the BER assessment, Warmer Homes, the One Stop Shop and
  the low-cost loan now have either a published figure or a verified
  no-single-amount status.
- All 15 eligibility rule sets are `VERIFIED`, including internal or external
  wall, windows, ventilation and the loan.
- The heat pump bundle has a verified combined cap of €14,500 for houses and
  €11,500 for apartments, stored per home type.
- Costs use published SEAI medians for the nine measures that have one. The
  wall entry uses its internal and external medians as a range. Solar thermal
  and ventilation have no current published median, so the planner says so
  rather than inventing a figure.
- The BER and bill heuristic path was removed. No BER band or bill saving is
  shown for an individual measure.

## Known model limits

These are deliberate, not missing data:

- Internal and external wall insulation share one grant entry. The published
  internal and external caps are stored as a range: €4,500 to €8,000 detached,
  €3,500 to €6,000 semi or end, €2,000 to €3,500 mid-terrace and €1,500 to
  €3,000 apartment. The costs use the internal and external medians as a range.
  The survey cannot know which route a contractor will recommend, so the entry
  does not choose one.
- Windows and external doors share one entry. The figure covers windows only.
  The €800 per door add-on, maximum two, is not a separate line.
- The heat pump grant is a cap, so it is not deducted from the net total. The
  planner leaves the net incomplete rather than pretending the maximum is the
  amount every home receives.
- Solar PV is priced at its €1,800 cap. The survey does not collect system size
  or a battery.
- Enhanced rates for qualifying welfare payments, HAP and RAS tenancies, and
  first-time buyers are not modelled.
- One Stop Shop whole-project medians are stored, but the scheme is a route,
  not a plan step.

## Before launch

- [ ] Have a solicitor review `/privacy`, `/terms`, `/disclaimer` and the quote
      consent wording. Bump `disclaimerVersion` afterwards.
- [x] Confirm `retentionMonths`, apply
      `supabase/migrations/20261130000001_lead_retention.sql`, confirm the
      `purge-expired-leads` cron job, test a deletion on a disposable aged
      request, and update the privacy page so it no longer says deletion is
      manual.
- [x] Set `NEXT_PUBLIC_SITE_URL` to the exact public https origin.
- [ ] Validate one grant page and the home page with the Schema Markup Validator
      or Rich Results Test.
- [ ] Check `/sitemap.xml` and `/robots.txt` on the deployed origin.
- [x] Configure the Supabase project, apply both migrations, verify RLS, and
      submit a disposable quote through `/admin`.
- [ ] Complete one real magic-link sign-in from the admin inbox and confirm
      only `ADMIN_EMAIL` is accepted.
- [ ] Configure a Resend sending domain and `RESEND_API_KEY` before sending
      notification email.
- [ ] Publish production only with explicit authorization.
- [ ] Re-check the volatile sources every month: Warmer Homes payment list,
      grant amounts, loan terms and median costs.

## Source pages

- <https://www.seai.ie/grants/home-energy-grants/individual-grants>
- <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation>
- <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors>
- <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems>
- <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants>
- <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant>
- <https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades>
- <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme>
- <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/home-energy-upgrade-loan-scheme/>
- <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf>
- <https://www.seai.ie/sites/default/files/grants/home-energy-grants/one-stop-shop/SEAI-OSS-Median-Costs-and-Grants.pdf>
