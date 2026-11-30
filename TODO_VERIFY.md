# TODO_VERIFY

Everything in here is a value **we refused to guess**. Fill these in from SEAI,
Citizens Information, gov.ie or Revenue, then run `npm run check:config`.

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

Every `rule.value` is `null`. A `null` threshold is never treated as a pass.

| Rule set | What to set |
|----------|-------------|
| `attic_insulation` | Latest year built; allowed property uses; which current attic states still qualify |
| `cavity_wall_insulation` | Latest year built; allowed property uses; which wall types qualify |
| `wall_insulation_internal_external` | Latest year built; allowed property uses; allowed wall types |
| `wall_insulation_second_measure` | Look-back window for the earlier grant; allowed property uses |
| `heat_pump_system` | Latest year built; allowed property uses; which measures satisfy the fabric/heat-loss standard |
| `boiler_scrappage` | Which current fuels qualify; which measure must accompany it |
| `heating_controls_upgrade` | Allowed property uses; BER band at or below which it applies |
| `solar_pv` | **The year cut-off has changed more than once — set the one that applies now**; allowed property uses |
| `solar_thermal` | Latest year built; allowed property uses |
| `windows_and_external_doors` | Latest year built; allowed property uses; which existing window types qualify |
| `ventilation` | Which wider works must accompany it |
| `warmer_homes_scheme` | The **exact** list of qualifying DSP payments; latest year built; owner-occupier only |
| `one_stop_shop` | Allowed property uses; target BER band |
| `low_cost_home_upgrade_loan` | Allowed property uses; minimum works value or BER uplift |

⚠️ **`warmer_homes_scheme` is the highest-risk entry in the app.** Getting this
wrong tells a vulnerable household they may get a free upgrade when they may
not. Keep it at `unclear` / “there is a scheme, confirm with SEAI” unless the
rule values are exact.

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

- [ ] `contactEmail` — the address for data requests and GDPR contact (currently `null`)
- [ ] `retentionMonths` — currently 12. Confirm before launch.
- [ ] `disclaimerVersion` — currently `DRAFT-0.1.0`. Bump when a solicitor reviews the wording.
- [ ] `lastVerified` — update every month when you re-check the sources

---

## 6. Legal copy to be drafted by a solicitor

Not written by us, because it is legal wording:

- [ ] Privacy policy: lawful basis, retention, the welfare-payment answer, contractor sharing, user rights
- [ ] Terms of use
- [ ] Disclaimer page
- [ ] **The exact consent wording** for the quote request. Current placeholder is *“I agree to be contacted by up to 3 registered contractors about my project.”* This is thin: it does not say how contractors are chosen. Recommended shape: name the category, the selection method, and that details are shared only with those contractors.

---

## 7. Stacking and caps — `config/stacking.json`

`boiler_scrappage_with_heat_pump` records that the Boiler Scrappage grant and
the heat pump grant may interact, without saying how. Set `rule` to `stackable`
or `combined_cap`, set `capEur` if it is a combined cap, add the quoted wording
and flip the status. While it is unverified, the result page's net total stays
incomplete rather than deducting both grants blindly.

## 8. Decisions we made for you (change any of these)

1. **15 supports, not 12.** Added `boiler_scrappage`, `solar_thermal`, `wall_insulation_second_measure`; the low-cost loan covers your “loan-based support” item.
2. **No “registered” claim in copy.** Until you actually check the SEAI register, the app should say “local contractors”, not “registered contractors”. This is in the quote form copy, so it lands in Phase 4.
3. **No county-based eligibility.** See section 2.
4. **Estimated €75 per lead** used only in the internal business model, never shown to users.
