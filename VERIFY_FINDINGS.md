# Verification findings

30 November 2026. Read from the live SEAI pages and the published median cost
PDFs. Nothing here is from memory. This records what the sources say, what is
now applied in `/config`, and which limits remain deliberate.

## Applied

| Grant | Amount | Basis |
|-------|--------|-------|
| Attic insulation | €1,100 to €2,000 | €2,000 detached, €1,500 semi or end, €1,400 mid-terrace, €1,100 apartment. |
| Cavity wall insulation | €700 to €1,800 | €1,800 detached, €1,300 semi or end, €850 mid-terrace, €700 apartment. |
| Heat pump system | Up to €14,500 houses, €11,500 apartments | The figure is a cap for the whole system. |
| Windows | €1,500 to €4,000 | €4,000 detached, €3,000 semi or end, €1,800 mid-terrace, €1,500 apartment. Doors are extra. |
| Heating controls | €700 fixed | Same for every home type. |
| Solar PV | Up to €1,800 | €700 per kWp up to 2kWp, €200 for each extra kWp up to 4kWp, capped at €1,800. |
| Solar thermal | €1,200 fixed | Same for every property type. |
| Boiler scrappage | €2,000 fixed | Oil, gas, electric storage or solid fuel heating removed. |
| Internal / external wall | €4,500 to €8,000 | Internal to external cap: €4,500 to €8,000 detached, €3,500 to €6,000 semi or end, €2,000 to €3,500 mid-terrace, €1,500 to €3,000 apartment. |
| Second wall measure | €4,500 to €8,000 | The same internal-to-external range when moving from cavity or internal to a higher wall standard. |
| Ventilation | €1,500 fixed | Mechanical ventilation under the One Stop Shop. |
| BER assessment | Cost, not a grant | Median €245 to €280, depending on home type. |
| Warmer Homes | No single amount | Fully funded for eligible homes. |
| One Stop Shop | No single amount | Per-measure grant table, deducted from the works. |
| Low-cost loan | Up to €75,000 | Repayable finance, minimum €5,000, at least 20% BER improvement. |

All fifteen rule sets are now `VERIFIED`, each with the source quote and date
stored beside it:

| Rule set | Conditions applied |
|----------|--------------------|
| Attic insulation | Built before 2011; owner occupier, landlord or holiday home; no previous attic grant |
| Cavity wall insulation | Built before 2011; owner occupier, landlord or holiday home; cavity walls |
| Heat pump system | Built before 2021; owner occupier, landlord or holiday home; HLI 2.3 or lower, or built from 2007 |
| Heating controls | Built before 2011; owner occupier, landlord or holiday home; no heat pump grant in the same project or before |
| Second wall measure | A previous cavity or internal wall grant; owner occupier, landlord or holiday home |
| Solar PV | Built before 2025; no previous PV grant |
| Solar thermal | Built before 2025 |
| Boiler scrappage | Oil, gas, solid fuel or electric storage; heat pump in the same project |
| BER assessment | Always required; no eligibility test |
| Warmer Homes | Owner occupied; built before 2006; a qualifying payment, including 6 months and a child under 7 for Jobseeker's and Disability Allowance |
| One Stop Shop | Built before 2011; owner occupier or private landlord; finished BER B or above |
| Internal / external wall | Built before 2011; owner occupier, landlord or holiday home; solid or timber-frame walls; whole-surface solution |
| Windows and doors | Built before 2011; owner occupier, landlord or holiday home; single or old double glazing; attic and walls rated Good or Very Good, a previous attic and wall grant, or HLI 2.3 or lower |
| Ventilation | Part of a wider project that includes fabric, heat pump or heating-controls work |
| Low-cost loan | Owner occupier or landlord; at least a 20% BER improvement |

Windows uses a dedicated BER Advisory rating question. A missing rating, or a
rating that needs improvement, stays unclear unless a prior attic and wall
grant or an HLI of 2.3 or lower supplies another official route.

The survey now collects the detailed prior-grant list, a heat-loss answer, a
wall-insulation answer, a BER Advisory fabric rating for windows, a
BER-improvement answer, and the specific payment condition for Warmer Homes,
which is what made all fifteen rule sets evaluable.

## Amounts vary by home type

`amountByHomeType` now stores the single-route figures, and the grant page and
totals resolve them from the house type answer. The two wall rows are one entry
stored in `amountRangeByHomeType`: the internal cap is the low end and the
external cap is the high end. The remaining variants are below.

| Measure | Detached | Semi / end | Mid-terrace | Apartment |
|---------|---------:|-----------:|------------:|----------:|
| Attic insulation | €2,000 | €1,500 | €1,400 | €1,100 |
| Cavity wall insulation | €1,800 | €1,300 | €850 | €700 |
| Internal wall insulation | €4,500 | €3,500 | €2,000 | €1,500 |
| External wall insulation | €8,000 | €6,000 | €3,500 | €3,000 |
| Windows | €4,000 | €3,000 | €1,800 | €1,500 |
| Heat pump system | €14,500 | €14,500 | €14,500 | €11,500 |

Enhanced amounts exist on top of these:

- Attic: €2,500 detached, €1,900 semi or end, €1,800 mid-terrace, €1,400
  apartment for first-time buyers, qualifying welfare payments, or HAP and RAS
  tenancies.
- Cavity: €2,300 detached, €1,700 semi or end, €1,100 mid-terrace, €900
  apartment for qualifying welfare payments or HAP and RAS tenancies.
- Heat pump: air-to-air is €9,500. The house figure is a bundle of up to €10,500
  for the unit, €2,000 for central heating works and €2,000 boiler scrappage.
- Doors: €800 each, maximum two, on top of the windows grant.
- Solar PV: up to €8,400 without a battery, or €9,000 with a battery, for
  qualifying DSP payments. The battery alone is €600.

The enhanced rates, the wall route choice, the doors add-on and the heat pump
bundle are still not modelled. Each needs either another amount dimension or
another survey answer. The wall entry handles its route as a published range
rather than choosing one side for the whole table.

## One entry covers two measures

`wall_insulation_internal_external` combines internal dry lining and external
wall insulation, which differ by up to €3,500 per home. The plan cannot know
which one a contractor will recommend, so a single amount would be wrong for
one of them. The entry therefore stores a range: `amountRangeByHomeType` holds
the published internal cap as the low end and the external cap as the high end,
and `costRangeEur` holds the internal and external medians. A detached home
shows €4,500 to €8,000, and the list shows the overall €1,500 to €8,000 range.
The second wall measure uses the same range.

`windows_and_external_doors` combines a windows grant that varies by home type
with a doors grant of €800 per door, maximum two. The checked figure on the
page covers the windows only; the doors add-on is not modelled as a line.

## The heat pump is a bundle

The €14,500 maximum already includes the €2,000 boiler scrappage and up to
€2,000 of central heating work. Keeping a separate €2,000 boiler scrappage entry
and a €14,500 heat pump entry would double count unless the stacking cap is
verified. `capByHomeType` now stores €14,500 for houses and €11,500 for
apartments, and `check:config` requires a real cap for a verified combined cap.

## Solar PV is priced per kWp

The app does not collect system size or battery, so only the €1,800 cap can be
shown. A per-unit model would need two more answers.

## Costs use published medians, with one route range

The SEAI PDF is dated August 2026 and covers January to June 2026. It gives a
median installed cost per measure per home type:

| Measure | Detached | Semi / end | Mid-terrace | Apartment |
|---------|---------:|-----------:|------------:|----------:|
| Attic insulation | €2,700 | €2,101 | €2,200 | €1,515 |
| Cavity wall insulation | €2,350 | €1,585 | €1,250 | €1,036 |
| Internal wall insulation | €8,600 | €9,843 | €9,804 | €5,736 |
| External wall insulation | €26,500 | €23,219 | €14,000 | €11,300 |
| Heating controls | €3,700 | €3,000 | €2,374 | €1,745 |
| BER assessment | €280 | €280 | €275 | €245 |
| Heat pump | €17,000 | €16,741 | €16,000 | €9,025 |
| Solar PV | €11,100 | €9,500 | €9,250 | €9,075 |
| Windows | €10,453 | €7,110 | €4,650 | €4,196 |
| Doors | €4,300 | €3,800 | €4,230 | €3,176 |

The PDF's grant column predates the September 2026 heat pump bundle, so only its
cost columns are used here. It has no median for solar thermal, ventilation, the
second wall measure or a whole One Stop Shop project.

The wall rows are the one route range. Internal dry lining and external wall
insulation share an entry, so the app uses the internal median as the low end
and the external median as the high end, for example €8,600 to €26,500 for a
detached home.

A single median is one point, not a range, so the app stores it in
`medianByHomeType` and displays it as "SEAI median €X", not as a range.
Filling both ends with the median would make the range copy false. The wall
entry is the exception because its two published medians are real endpoints,
so it uses `costRangeEur` and has no `medianByHomeType` field.
Per-type medians are applied for attic, cavity, heating controls, BER, heat
pump, solar PV, windows and the One Stop Shop whole-project cost. Solar thermal
and ventilation have no current median and are left without a cost entry; the
planner says so rather than inventing a figure. This is not an unverified
figure: SEAI publishes neither a per-measure median nor a per-home-type cost
for them, so the page names the gap and leaves the total incomplete.

The landing page reports 12 of 15 supports with a single published amount. The
other three are the BER assessment, which is a cost, and Warmer Homes and the
One Stop Shop, which are routes without a single amount. All 15 supports and
all 15 rule sets are verified.

## BER and bill heuristics removed

`bandSteps` and `annualSavingPercent` were not published per measure. Rather
than invent them, the heuristic config, schema, engine path and workbench
controls were removed. The app shows no BER band or bill saving. A BER
assessment remains a separate cost.

## Special entries

- Warmer Homes: fully funded, owner-occupied, built before 2006, a qualifying
  payment, and a survey that confirms the home is suitable. Jobseeker's and
  Disability Allowance only count after 6 months and with a child under 7;
  Carer's Allowance requires living with the person cared for. There is no
  single amount; 100% of eligible works is the only accurate representation.
- One Stop Shop: a per-measure grant table applied to a project that reaches
  BER B2, not a percentage of the works.
- Low-cost loan: repayable finance, not a grant. The rate still needs a source.
- BER assessment: a cost, not a grant. The €50 support is a separate line.

## Questionnaire gaps

These facts are still needed for the remaining eligibility rules and amounts,
and the survey does not ask for them:

- solar PV system size and whether a battery is included
- how many external doors are being replaced
- which internal or external wall route a contractor will recommend

## Effect on the plan

- Step 8: all 15 grant entries are verified. The wall entry carries an
  internal-to-external cap range, ventilation carries €1,500, and the schemes
  and loan are modelled as a route or repayable finance rather than a single
  grant amount.
- Step 10: all 15 rule sets are verified.
- Step 12: costs use a median display mode, except the wall entry, which uses
  the internal-to-external median range. The two measures without a current
  median have no cost entry and are named as unpublished.
- Step 13: the BER and bill heuristic path was removed; no such estimate is published.
- Step 14: `npm run check:config:strict` exits 0 with 0 unverified entries.
- Step 16 has config version 0.6.0.
- Step 17 is done: `contactEmail` is set to the launch address.

## Sources

- https://www.seai.ie/grants/home-energy-grants/individual-grants/attic-insulation
- https://www.seai.ie/grants/home-energy-grants/individual-grants/wall-insulation
- https://www.seai.ie/grants/home-energy-grants/individual-grants/windows-and-doors
- https://www.seai.ie/grants/home-energy-grants/individual-grants/heat-pump-systems
- https://www.seai.ie/grants/home-energy-grants/individual-grants/heating-upgrade-grants
- https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-electricity-grant
- https://www.seai.ie/grants/home-energy-grants/individual-grants/solar-water-heating-grant
- https://www.seai.ie/grants/home-energy-grants/fully-funded-upgrades-for-eligible-homes
- https://www.seai.ie/grants/home-energy-grants/one-stop-shop
- https://www.seai.ie/sites/default/files/publications/Median-costs-of-individual-energy-upgrades.pdf
- https://www.seai.ie/sites/default/files/grants/home-energy-grants/one-stop-shop/SEAI-OSS-Median-Costs-and-Grants.pdf
- https://www.citizensinformation.ie/en/housing/housing-grants-and-schemes/grants-for-home-renovations-and-improvements/home-energy-upgrade-loan-scheme/
