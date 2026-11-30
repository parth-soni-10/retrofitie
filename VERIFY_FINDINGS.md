# Verification findings

30 November 2026. Read from the live SEAI pages and the published median cost
PDF. Nothing here is from memory. This records what the sources say and why most
of it is not in `/config` yet.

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

Eleven of the fifteen rule sets are now `VERIFIED`, each with the source quote
and date stored beside it:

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
| Warmer Homes | Owner occupied; built before 2006; a qualifying payment |
| One Stop Shop | Built before 2011; owner occupier or private landlord; finished BER B or above |

The four still pending are internal or external wall insulation, windows and
doors, ventilation, and the low-cost loan. They need the internal/external split,
the windows fabric condition, the ventilation project condition and the loan's
20% BER improvement test.

The survey now collects the detailed prior-grant list and a heat-loss answer,
which is what made the attic, heating-controls, second-wall and heat-pump rules
evaluable.

## Amounts vary by home type

`amountByHomeType` now stores these figures, and the grant page and totals
resolve them from the house type answer. The remaining variants are below.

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

The enhanced rates, the wall split, the doors add-on and the heat pump bundle
are still not modelled. Each needs either another amount dimension or another
survey answer.

## One entry covers two measures

`wall_insulation_internal_external` combines internal dry lining and external
wall insulation, which differ by up to €3,500 per home. The plan cannot know
which one a contractor will recommend, so a single amount would be wrong for
one of them.

`windows_and_external_doors` combines a windows grant that varies by home type
with a doors grant of €800 per door, maximum two. The checked figure on the
page covers the windows only; the doors add-on is not modelled as a line.

## The heat pump is a bundle

The €14,500 maximum already includes the €2,000 boiler scrappage and up to
€2,000 of central heating work. Keeping a separate €2,000 boiler scrappage entry
and a €14,500 heat pump entry would double count unless the stacking cap is
verified. The cap also varies by home type, which the current stacking schema
cannot express.

## Solar PV is priced per kWp

The app does not collect system size or battery, so only the €1,800 cap can be
shown. A per-unit model would need two more answers.

## Costs are medians, not ranges

The SEAI PDF is dated August 2026 and covers January to June 2026. It gives a
median installed cost per measure per home type, not a range:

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

The app promises a range with a realistic bad case. A median is one point, not a
range. Filling both ends with the median would be accurate but would make the
"range" copy false; adding a percentage either side would be invented. Either
add a median display mode, or collect two or three contractor quotes per
measure.

## BER and bill heuristics have no source

`bandSteps` and `annualSavingPercent` are not published per measure. They remain
null. They need your signed-off ranges, not a source lookup.

## Special entries

- Warmer Homes: fully funded, owner-occupied, built before 2006, a qualifying
  payment, and a survey that confirms the home is suitable. There is no single
  amount; 100% of eligible works is the only accurate representation.
- One Stop Shop: a per-measure grant table applied to a project that reaches
  BER B2, not a percentage of the works.
- Low-cost loan: repayable finance, not a grant. The rate still needs a source.
- BER assessment: a cost, not a grant. The €50 support is a separate line.

## Questionnaire gaps

These facts are still needed for the remaining eligibility rules and amounts,
and the survey does not ask for them:

- whether walls and attic already meet the "good" insulation test for windows
- solar PV system size and whether a battery is included
- how many external doors are being replaced

## Effect on the plan

- Step 8: 8 of 15 entries have a checked figure. Internal/external wall is two
  measures in one entry, the second wall measure has no separate amount,
  ventilation is priced only inside a One Stop Shop project, and Warmer Homes,
  One Stop Shop, the loan and the BER assessment are not single grant amounts.
- Step 10: 11 of 15 rule sets are verified. Internal or external wall, windows,
  ventilation and the low-cost loan remain open.
- Step 12 needs a range source or a median display mode.
- Step 13 needs your sign-off.
- Step 14 cannot pass while 34 entries remain `NEEDS_VERIFICATION`.
- Step 16 has config version 0.4.0.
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
