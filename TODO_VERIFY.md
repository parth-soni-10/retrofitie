# TODO_VERIFY

Everything in here is a value **we refused to guess**. Fill these in from SEAI,
Citizens Information, gov.ie or Revenue, then run `npm run check:config`.

> **30 November 2026:** attic, cavity, heat pump, windows, heating controls,
> solar PV, solar thermal and boiler scrappage have checked figures. Eleven of
> the fifteen eligibility rule sets are verified. The remaining four are
> internal or external wall, windows, ventilation and the low-cost loan.
> `VERIFY_FINDINGS.md` records the exact conditions and the model gaps.

Nothing below is required for development. The app runs, builds and reads
correctly with every value `null` — it just says *“Grant amount being updated,
check SEAI”* instead of showing a number, and leaves that entry out of your
totals.

---

## 1. Grant amounts — `config/grants.json`

For each entry, set `amountEur`, `amountType` (`fixed` / `per_unit` /
`percentage` / `cap`), `unit`, and flip `status` to `"VERIFIED"`.

| # | id | What to confirm |
|---|----|-----------------|
| 1 | `attic_insulation` | Amount, and whether it is per home or per m² |
| 2 | `cavity_wall_insulation` | Amount, and whether it is per home or per m² |
| 3 | `wall_insulation_internal_external` | Amount; SEAI has separate internal/external rates — decide if one entry or two |
| 4 | `heat_pump_system` | Amount, and whether it varies by heat pump type |
| 5 | `boiler_scrappage` | Amount, and whether it stacks with the heat pump grant |
| 6 | `heating_controls_upgrade` | Amount |
| 7 | `solar_pv` | Amount, and how the per-kW cap works |
| 8 | `solar_thermal` | Amount |
| 9 | `windows_and_external_doors` | Amount, and any per-window cap |
| 10 | `ventilation` | Amount — confirm whether it is grant-aided on its own at all |
| 11 | `wall_insulation_second_measure` | Amount, and the exact qualifying condition |
| 12 | `ber_assessment` | Not a grant. Record the typical cost in `config/costs.json`, leave `amountEur` null here |
| 13 | `warmer_homes_scheme` | Confirm it is fully funded (no homeowner contribution) and what the application route is |
| 14 | `one_stop_shop` | Confirm the mechanism: is `amountType` `percentage` of works, a per-measure table, or a flat uplift? |
| 15 | `low_cost_home_upgrade_loan` | Confirm the scheme still exists, the lender list, and the rate — this is a loan, not a grant |

**Also confirm:** does any Revenue-based relief apply to retrofit work that we
should add as a `finance` or `grant` entry? We did not invent one.

---

## 2. Eligibility thresholds — `config/eligibility.json`

Eleven rule sets are verified. The four still open are:

| Rule set | What to set |
|----------|-------------|
| `wall_insulation_internal_external` | Latest year built; allowed property uses; allowed wall types |
| `windows_and_external_doors` | Latest year built; allowed property uses; the attic and wall insulation condition; which existing window types qualify |
| `ventilation` | Which wider works must accompany it |
| `low_cost_home_upgrade_loan` | Allowed property uses; the 20% BER improvement test |

Verified on 30 November 2026: attic, cavity, heat pump, heating controls,
second wall measure, solar PV, solar thermal, boiler scrappage, BER assessment,
Warmer Homes and One Stop Shop. `VERIFY_FINDINGS.md` lists the conditions.

⚠️ **`warmer_homes_scheme` remains the highest-risk entry.** It is now exact
(owner-occupied, built before 2006, a qualifying payment), but the payment list
can change. Re-check it every month.

**Decision needed:** does county or Eircode affect eligibility for anything? We
assume not — county is currently collected only for lead routing. If any
scheme is area-based, say so and we add a rule type rather than hardcoding it.

---

## 3. Cost ranges — `config/costs.json`

12 measures × 6 home types = 72 ranges, all `[null, null]`.

For each `costRangeEur[homeType]` give a **realistic installed** range, before
grant, in euro. Suggested sources: SEAI’s published median costs, plus two or
three contractor quotes per measure.

Two honesty notes:
- Keep the low end achievable and the high end a genuinely bad case.
- `one_stop_shop` should be a **whole-project** range, not a per-measure one.

---

## 4. BER and bill heuristics — `config/ber-impact.json`

These are the only genuinely invented numbers the app will ever show, so they
need your sign-off, not just a value.

- `bandSteps`: how many BER bands this measure typically moves, as `[low, high]`
- `annualSavingPercent`: roughly what share of the annual bill it saves, `[low, high]`

**Decision needed:** do you want these derived from a simple rule table (e.g.
attic always +1 band), or kept hand-tuned per measure? Hand-tuned is more
honest; a rule table is maintainable. We recommend hand-tuned with a comment
on how each range was reached.

---

## 5. Meta and legal — `config/meta.json`

- [x] `contactEmail` — set to `soni.soni.parth@gmail.com`. The privacy, terms and disclaimer pages read it.
- [ ] `retentionMonths` — currently 12. Confirm before launch, then add and test the scheduled deletion job. The privacy page says automated deletion is not running yet.
- [ ] `disclaimerVersion` — currently `DRAFT-0.2.0`. Bump when a solicitor reviews the wording.
- [ ] `lastVerified` — update every month when you re-check the sources

---

## 6. Legal copy to be reviewed by a solicitor

The pages now exist as plain-English drafts. They are marked "Draft for legal
review" and are not final wording.

- [ ] `/privacy` — check the lawful basis, retention, the welfare-payment answer, contractor sharing and user rights. It currently says automated deletion is not running yet.
- [ ] `/terms` — check the liability wording, acceptable use, intellectual property and governing law.
- [ ] `/disclaimer` — check the grant, cost, BER, loan and contractor statements.
- [ ] **The exact consent wording** for the quote request. The current placeholder is in `src/lib/leads/schema.ts`: it says local contractors, names the three things shared and the maximum number of contractors. It still needs a solicitor's review, and it does not yet say how the contractors are selected.
- [ ] **Contractor selection.** The pages say details may be shared with up to three local contractors. Decide and document how those contractors are chosen before the first lead is sent.

---

## 7. Stacking and caps — `config/stacking.json`

`boiler_scrappage_with_heat_pump` records that the Boiler Scrappage grant and
the heat pump grant may interact, without saying how. Set `rule` to `stackable`
or `combined_cap`, set `capEur` if it is a combined cap, add the quoted wording
and flip the status. While it is unverified, the result page's net total stays
incomplete rather than deducting both grants blindly.

## 8. Decisions we made for you (change any of these)

1. **15 supports, not 12.** Added `boiler_scrappage`, `solar_thermal`, `wall_insulation_second_measure`; the low-cost loan covers your “loan-based support” item.
2. **No “registered” claim in copy.** Until you actually check the SEAI register, the app should say “local contractors”, not “registered contractors”. The Phase 4 quote form and consent wording follow this.
3. **No county-based eligibility.** See section 2.
4. **Estimated €75 per lead** used only in the internal business model, never shown to users.

---

## 9. Phase 5 launch checks

- [ ] Set `NEXT_PUBLIC_SITE_URL` to the exact public https origin. It drives canonical tags, JSON-LD, the sitemap and the magic-link origin.
- [x] Set `contactEmail` in `config/meta.json`, then rebuild so the legal pages pick it up.
- [ ] Have a solicitor review the three legal pages and the quote consent wording. Bump `disclaimerVersion` afterwards.
- [ ] Add the scheduled deletion job for `retentionMonths`, test it, then update the privacy page so it no longer says deletion is manual.
- [ ] Validate one grant page and the home page with the Schema Markup Validator or Rich Results Test.
- [ ] Check `/sitemap.xml` and `/robots.txt` on the deployed origin. The sitemap should list every grant page and no admin or result page.
- [x] Add an Open Graph image. `src/app/opengraph-image.tsx` generates it, and pages that set their own `openGraph` include `OG_IMAGE`.
- [ ] Re-run `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build` after the environment values are set.
