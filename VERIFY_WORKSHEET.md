# Verification worksheet

Generated from `/config` by `npm run verify:worksheet`. Regenerate it after
every config edit instead of editing it by hand.

Nothing here changes a status. To verify one entry: open its source, copy the
sentence that contains the figure into `sourceQuote`, set `lastVerified` to the
day you read it, then change `status` to `VERIFIED`. Run `npm run check:config`
afterwards.

## Summary

| File | Entries | Still unverified | Open values |
|------|---------|------------------|-------------|
| `grants.json` | 15 | 7 | 19 fields (amount, type, quote) |
| `costs.json` | 12 | 12 | 72 of 72 ranges |
| `ber-impact.json` | 10 | 10 | 10 of 10 entries |
| `eligibility.json` | 15 | 4 | 11 thresholds |
| `stacking.json` | 1 | 1 | 2 fields |
| `meta.json` | 1 | n/a | contactEmail set |

## 1. Grants, schemes, finance and costs

A verified entry needs `amountEur`, `amountType`, `unit`, `sourceUrl`,
`sourceQuote` and a `lastVerified` date. A `cost_only` entry still needs a real
amount; it is a price, not a grant. A `scheme` or `finance` entry needs the
mechanism in `amountType` and `unit`, not a fake per-home figure.

| # | id | kind | amount | type | unit | quote | source |
|---|----|------|--------|------|------|-------|--------|
| 1 | `attic_insulation` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation> |
| 2 | `cavity_wall_insulation` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> |
| 3 | `wall_insulation_internal_external` | grant | **null** | **null** | per home | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| 4 | `wall_insulation_second_measure` | grant | **null** | **null** | per home | **no** | <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> |
| 5 | `heat_pump_system` | grant | **null** | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> |
| 6 | `boiler_scrappage` | grant | €2,000 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> |
| 7 | `heating_controls_upgrade` | grant | €700 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants> |
| 8 | `solar_pv` | grant | €1,800 | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant> |
| 9 | `solar_thermal` | grant | €1,200 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant> |
| 10 | `windows_and_external_doors` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors> |
| 11 | `ventilation` | grant | **null** | **null** | per home | **no** | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> |
| 12 | `ber_assessment` | cost_only | **null** | **null** | per assessment | **no** | <https://www.seai.ie/grants/home-energy-grants> |
| 13 | `warmer_homes_scheme` | scheme | **null** | **null** | per home | **no** | <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme> |
| 14 | `one_stop_shop` | scheme | **null** | percentage | per home | **no** | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> |
| 15 | `low_cost_home_upgrade_loan` | finance | **null** | percentage | per project | **no** | <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> |

## 2. Cost ranges, before grant, in euro

12 measures across 6 home types. A range is usable
only when both ends are real numbers.

| id | Detached | Semi-detached | Mid-terrace | End-terrace | Apartment | Other | source |
|----|------|------|------|------|------|------|--------|
| `attic_insulation` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `cavity_wall_insulation` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `wall_insulation_internal_external` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `wall_insulation_second_measure` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> |
| `heat_pump_system` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `heating_controls_upgrade` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `solar_pv` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `solar_thermal` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `windows_and_external_doors` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `ventilation` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> |
| `ber_assessment` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants> |
| `one_stop_shop` | **null** | **null** | **null** | **null** | **null** | **null** | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> |

## 3. Eligibility rules

A null threshold is never treated as a pass. The note is the instruction for
the person verifying the entry, not copy for the site.

### `attic_insulation` (grant `attic_insulation`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 2011. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `no_previous_attic_grant` (`previousGrantNotReceived`): The source excludes homes with previous funding for an attic insulation grant at this MPRN. Current value: ["attic"].

### `cavity_wall_insulation` (grant `cavity_wall_insulation`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 31 December 2010 for insulation measures. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `cavity_present` (`wallTypeIn`): Cavity wall insulation is injected into cavity walls. Solid and timber-frame walls take the internal or external route. Current value: ["cavity"].

### `wall_insulation_internal_external` (grant `wall_insulation_internal_external`)

Status: NEEDS_VERIFICATION. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants>.

- [ ] `built_before` (`yearBuiltBefore`): Set the latest year of construction SEAI allows for this grant. Current value: **null**.
- [ ] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord / second_home are allowed. Current value: **null**.
- [ ] `solid_wall` (`wallTypeIn`): Set allowed wall types. Solid walls usually qualify; filled cavities usually do not. Current value: **null**.

### `wall_insulation_second_measure` (grant `wall_insulation_second_measure`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation>.

- [x] `previous_grant` (`previousGrantIn`): A previous external wall grant rules the second measure out. Current value: ["cavity_wall","internal_wall"].
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].

### `heat_pump_system` (grant `heat_pump_system`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 2021. Current value: 2021.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `heat_loss` (`heatLossIndicatorAtMost`): Better Energy Homes requires an HLI of 2.3 W/(K.m2) or lower, unless the home was built from 2007 onwards. Current value: 2.3.

### `boiler_scrappage` (grant `boiler_scrappage`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems>.

- [x] `has_fossil_boiler` (`mainHeatingFuelIn`): Only replacing an existing oil, gas or solid-fuel boiler qualifies. Set allowed current fuels. Current value: ["oil","gas","solid_fuel","electric"].
- [x] `installs_heat_pump` (`requiresMeasure`): Tied to a heat pump installation. Set the required measure id. Current value: ["heat_pump"].

### `heating_controls_upgrade` (grant `heating_controls_upgrade`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 2011. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `no_heat_pump_grant` (`previousGrantNotReceived`): SEAI excludes homes that have already claimed a heat pump system grant. Current value: ["heat_pump"].
- [x] `not_installing_heat_pump` (`doesNotIncludeMeasure`): SEAI excludes applications that are also applying for a heat pump system grant. Current value: ["heat_pump"].

### `solar_pv` (grant `solar_pv`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant>.

- [x] `built_before` (`yearBuiltBefore`): SEAI has changed this cut-off more than once. Set the year that applies now. Current value: 2025.
- [x] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord / second_home are allowed. Current value: ["owner_occupier","landlord","second_home"].
- [ ] `no_existing_pv` (`noSolarPvInstalled`): Homes that already received a solar PV grant are normally excluded. Current value: **null**.

### `solar_thermal` (grant `solar_thermal`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant>.

- [x] `built_before` (`yearBuiltBefore`): Set the latest year of construction SEAI allows for this grant. Current value: 2025.
- [x] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord / second_home are allowed. Current value: ["owner_occupier","landlord","second_home"].

### `windows_and_external_doors` (grant `windows_and_external_doors`)

Status: NEEDS_VERIFICATION. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants>.

- [ ] `built_before` (`yearBuiltBefore`): Set the latest year of construction SEAI allows for this grant. Current value: **null**.
- [ ] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord / second_home are allowed. Current value: **null**.
- [ ] `window_standard` (`windowTypeIn`): Set which existing window types are worth replacing under the scheme. Current value: **null**.

### `ventilation` (grant `ventilation`)

Status: NEEDS_VERIFICATION. Source: <https://www.seai.ie/grants/home-energy-grants/one-stop-shop>.

- [ ] `airtightness_work` (`requiresAnyMeasure`): Ventilation is normally only supported as part of a wider airtightness upgrade. Current value: **null**.

### `ber_assessment` (grant `ber_assessment`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants>.

- [x] `always_required` (`always`): A BER assessment is a cost, not a grant. Every grant applicant needs a post-works BER. Current value: not needed.

### `warmer_homes_scheme` (grant `warmer_homes_scheme`)

Status: VERIFIED. Source: <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme>.

- [x] `owner_occupied` (`propertyUseIn`): This scheme is for owner-occupied homes only. Rentals and second homes do not qualify. Current value: ["owner_occupier"].
- [ ] `qualifying_payment` (`receivesQualifyingWelfarePayment`): The household answers this directly. The full payment list is on the Citizens Information page. Current value: **null**.
- [x] `built_before` (`yearBuiltBefore`): The home must have been built and occupied before 2006. Current value: 2006.

### `one_stop_shop` (grant `one_stop_shop`)

Status: VERIFIED. Source: <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade/>.

- [x] `built_before` (`yearBuiltBefore`): The property must have been built and occupied before 2011. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Homeowners and private landlords can apply. Second homes are not included in the scheme definition. Current value: ["owner_occupier","landlord"].
- [x] `ber_target` (`berTargetReachable`): The scheme requires a finished BER of B or above. Current value: `b`.

### `low_cost_home_upgrade_loan` (grant `low_cost_home_upgrade_loan`)

Status: NEEDS_VERIFICATION. Source: <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades>.

- [ ] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord are allowed. Current value: **null**.
- [ ] `project_scope` (`requiresAnyMeasure`): Set the minimum works value or minimum BER improvement a lender requires. Current value: **null**.

## 4. BER and bill heuristics

These are the only invented numbers the product shows. Each range needs a
comment explaining how it was reached, and a decision that it is hand-tuned
rather than derived from a rule table.

| id | BER bands | Annual bill saving | quote | source |
|----|-----------|--------------------|-------|--------|
| `attic_insulation` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `cavity_wall_insulation` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `wall_insulation_internal_external` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `wall_insulation_second_measure` | **null** | **null** | **no** | <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> |
| `heat_pump_system` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `heating_controls_upgrade` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `solar_pv` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `solar_thermal` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `windows_and_external_doors` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/individual-grants> |
| `ventilation` | **null** | **null** | **no** | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> |

## 5. Stacking

### `boiler_scrappage_with_heat_pump`

Grants: `boiler_scrappage` and `heat_pump_system`.

- [ ] Rule: **null** (set `stackable` or `combined_cap`).
- [ ] Cap: **null** (only for `combined_cap`).
- [ ] Source quote: **null**.
- Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/support-for-individual-grants>.

## 6. Meta and legal

- [x] `contactEmail`: soni.soni.parth@gmail.com. Required before launch.
- [ ] `retentionMonths`: 12. Confirm it, then make the Supabase deletion job match.
- [ ] `disclaimerVersion`: `DRAFT-0.2.0`. Bump after legal review.
- [ ] `lastVerified`: `2026-11-30`. Update in the same pass as the data.

## 7. Source pages

One visit per page rather than one per entry. Counts show how much depends on
the page.

| Source | Entries |
|--------|---------|
| <https://www.seai.ie/grants/home-energy-grants/individual-grants> | 20 |
| <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> | 7 |
| <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> | 6 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> | 4 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme> | 3 |
| <https://www.seai.ie/grants/home-energy-grants> | 3 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants> | 3 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> | 3 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant> | 2 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade> | 1 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade/> | 1 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/support-for-individual-grants> | 1 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors> | 1 |

## 8. Definition of done

- [ ] `npm run check:config` reports no unverified entries.
- [ ] `npm run check:config:strict` exits 0.
- [ ] `npm run build:strict` succeeds.
- [ ] Every legal page has had solicitor review and `disclaimerVersion` is bumped.
- [ ] The Supabase deletion job matches `retentionMonths` and has been tested.
