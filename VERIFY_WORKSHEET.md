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
| `grants.json` | 15 | 0 | 0 fields (amount, type, quote) |
| `costs.json` | 9 | 0 | 0 of 45 figures |
| `eligibility.json` | 15 | 0 | 0 thresholds |
| `stacking.json` | 1 | 0 | 0 fields |
| `meta.json` | 1 | n/a | contactEmail set |

## 1. Grants, schemes, finance and costs

A verified grant or finance entry needs a checked amount in `amountEur`,
`amountByHomeType` or `amountRangeByHomeType`, plus `amountType`, `unit`,
`sourceUrl`, `sourceQuote` and a `lastVerified` date. A `cost_only` entry is
a price, not a grant. A `scheme` may have no single amount.

| # | id | kind | amount | type | unit | quote | source |
|---|----|------|--------|------|------|-------|--------|
| 1 | `attic_insulation` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation> |
| 2 | `cavity_wall_insulation` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> |
| 3 | `wall_insulation_internal_external` | grant | **null** | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> |
| 4 | `wall_insulation_second_measure` | grant | **null** | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> |
| 5 | `heat_pump_system` | grant | **null** | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> |
| 6 | `boiler_scrappage` | grant | €2,000 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> |
| 7 | `heating_controls_upgrade` | grant | €700 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants> |
| 8 | `solar_pv` | grant | €1,800 | cap | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant> |
| 9 | `solar_thermal` | grant | €1,200 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant> |
| 10 | `windows_and_external_doors` | grant | **null** | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors> |
| 11 | `ventilation` | grant | €1,500 | fixed | per home | yes | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades> |
| 12 | `ber_assessment` | cost_only | **null** | **null** | per assessment | yes | <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants> |
| 13 | `warmer_homes_scheme` | scheme | **null** | **null** | per home | yes | <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme> |
| 14 | `one_stop_shop` | scheme | **null** | **null** | per home | yes | <https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades> |
| 15 | `low_cost_home_upgrade_loan` | finance | €75,000 | cap | maximum loan | yes | <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/home-energy-upgrade-loan-scheme/> |

## 2. Installed costs, before grant, in euro

9 measures across 6 home types. A figure is
usable when a median is published or both ends of a range are real numbers.

| id | Detached | Semi-detached | Mid-terrace | End-terrace | Apartment | Other | source |
|----|------|------|------|------|------|------|--------|
| `attic_insulation` | median 2,700 | median 2,101 | median 2,200 | median 2,101 | median 1,515 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `cavity_wall_insulation` | median 2,350 | median 1,585 | median 1,250 | median 1,585 | median 1,036 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `wall_insulation_internal_external` | 8,600 to 26,500 | 9,843 to 23,219 | 9,804 to 14,000 | 9,843 to 23,219 | 5,736 to 11,300 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `heat_pump_system` | median 17,000 | median 16,741 | median 16,000 | median 16,741 | median 9,025 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `heating_controls_upgrade` | median 3,700 | median 3,000 | median 2,374 | median 3,000 | median 1,745 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `solar_pv` | median 11,100 | median 9,500 | median 9,250 | median 9,500 | median 9,075 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `windows_and_external_doors` | median 10,453 | median 7,110 | median 4,650 | median 7,110 | median 4,196 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `ber_assessment` | median 280 | median 280 | median 275 | median 280 | median 245 | **null** | <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> |
| `one_stop_shop` | median 66,304 | median 62,881 | median 52,099 | median 62,881 | median 20,638 | **null** | <https://www.seai.ie/sites/default/files/grants/home-energy-grants/one-stop-shop/SEAI-OSS-Median-Costs-and-Grants.pdf> |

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

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 31 December 2010 for insulation measures. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `solid_wall` (`wallTypeIn`): Solid and timber-frame walls take internal or external insulation. Cavity walls use cavity fill. Current value: ["solid","timber_frame"].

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

- [x] `qualifying_heating_system` (`mainHeatingFuelIn`): Only an existing oil, gas or solid-fuel boiler, or an electric storage system, qualifies. Panel or other direct electric heating does not. Current value: ["oil","gas","solid_fuel","electric_storage"].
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
- [x] `no_previous_solar_pv_grant` (`previousGrantNotReceived`): The source excludes homes with previous funding for solar PV at this MPRN. Current value: ["solar_pv"].

### `solar_thermal` (grant `solar_thermal`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant>.

- [x] `built_before` (`yearBuiltBefore`): Set the latest year of construction SEAI allows for this grant. Current value: 2025.
- [x] `property_use` (`propertyUseIn`): Set which of owner_occupier / landlord / second_home are allowed. Current value: ["owner_occupier","landlord","second_home"].

### `windows_and_external_doors` (grant `windows_and_external_doors`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors>.

- [x] `built_before` (`yearBuiltBefore`): SEAI requires the home to have been built and occupied before 2011. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Owner occupiers, landlords of tenanted homes and holiday homes can apply. Tenants cannot. Current value: ["owner_occupier","landlord","second_home"].
- [x] `window_standard` (`windowTypeIn`): Single glazing and older double glazing qualify. Modern double glazing does not. Current value: ["single","double_old"].
- [x] `fabric_ready` (`fabricInsulationGood`): Pass when both attic and walls are Good or Very Good on the BER Advisory Report, or both an attic and a wall insulation grant were received before, or the heat loss indicator is 2.3 or lower. Otherwise unclear, because insulation in the same project can still change the post-works HLI. Current value: not needed.

### `ventilation` (grant `ventilation`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades>.

- [x] `airtightness_work` (`requiresAnyMeasure`): Mechanical ventilation is a One Stop Shop measure paid alongside the wider upgrade, not a standalone job. Current value: ["attic","walls","windows","heat_pump","heating_controls"].

### `ber_assessment` (grant `ber_assessment`)

Status: VERIFIED. Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants>.

- [x] `always_required` (`always`): A BER assessment is a cost, not a grant. Every grant applicant needs a post-works BER. Current value: not needed.

### `warmer_homes_scheme` (grant `warmer_homes_scheme`)

Status: VERIFIED. Source: <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme>.

- [x] `owner_occupied` (`propertyUseIn`): This scheme is for owner-occupied homes only. Rentals and second homes do not qualify. Current value: ["owner_occupier"].
- [x] `qualifying_payment` (`receivesQualifyingWelfarePayment`): The questionnaire asks the household to pick the payment and its condition. Jobseeker's and Disability Allowance only count after 6 months and with a child under 7. Carer's Allowance requires living with the person cared for. Current value: not needed.
- [x] `built_before` (`yearBuiltBefore`): The home must have been built and occupied before 2006. Current value: 2006.

### `one_stop_shop` (grant `one_stop_shop`)

Status: VERIFIED. Source: <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade/>.

- [x] `built_before` (`yearBuiltBefore`): The property must have been built and occupied before 2011. Current value: 2011.
- [x] `property_use` (`propertyUseIn`): Homeowners and private landlords can apply. Second homes are not included in the scheme definition. Current value: ["owner_occupier","landlord"].
- [x] `ber_target` (`berTargetReachable`): The scheme requires a finished BER of B or above. Current value: `b`.

### `low_cost_home_upgrade_loan` (grant `low_cost_home_upgrade_loan`)

Status: VERIFIED. Source: <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/home-energy-upgrade-loan-scheme/>.

- [x] `property_use` (`propertyUseIn`): The loan is for the home you live in or a property you rent out. Current value: ["owner_occupier","landlord"].
- [x] `ber_improvement` (`berImprovementAtLeast`): The upgrade must achieve at least a 20% improvement in the home's current Building Energy Rating. Current value: 20.

## 4. Stacking

### `boiler_scrappage_with_heat_pump`

Grants: `boiler_scrappage` and `heat_pump_system`.

- [x] Rule: combined_cap (set `stackable` or `combined_cap`).
- [x] Cap: €14,500 (only for `combined_cap`).
- [x] Source quote: The maximum Heat Pump System grant ... has been increased to €14,500 ... This heat pump system grant bundle is made up of the following three components: Up to €10,500 Heat Pump Unit Grant; Up to €2,000 Central Heating Grant ...; Up to €2,000 Boiler Scrappage Grant..
- Source: <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems>.

## 5. Meta and legal

- [x] `contactEmail`: soni.soni.parth@gmail.com. Required before launch.
- [ ] `retentionMonths`: 12. Confirm it, then make the Supabase deletion job match.
- [ ] `disclaimerVersion`: `DRAFT-0.3.0`. Bump after legal review.
- [ ] `lastVerified`: `2026-11-30`. Update in the same pass as the data.

## 6. Source pages

One visit per page rather than one per entry. Counts show how much depends on
the page.

| Source | Entries |
|--------|---------|
| <https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf> | 8 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation> | 6 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems> | 5 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants> | 4 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/warmer-homes-scheme> | 3 |
| <https://www.seai.ie/grants/home-energy-grants/one-stop-shop/multiple-energy-upgrades> | 3 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/home-energy-upgrade-loan-scheme/> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant> | 2 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors> | 2 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade> | 1 |
| <https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/grants-for-a-home-energy-upgrade/> | 1 |
| <https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/energy-upgrades> | 1 |
| <https://www.seai.ie/grants/home-energy-grants> | 1 |
| <https://www.seai.ie/grants/home-energy-grants/individual-grants> | 1 |
| <https://www.seai.ie/grants/home-energy-grants/one-stop-shop> | 1 |
| <https://www.seai.ie/sites/default/files/grants/home-energy-grants/one-stop-shop/SEAI-OSS-Median-Costs-and-Grants.pdf> | 1 |

## 7. Definition of done

- [ ] `npm run check:config` reports no unverified entries.
- [ ] `npm run check:config:strict` exits 0.
- [ ] `npm run build:strict` succeeds.
- [ ] Every legal page has had solicitor review and `disclaimerVersion` is bumped.
- [ ] The Supabase deletion job matches `retentionMonths` and has been tested.
