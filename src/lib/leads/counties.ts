/** The 26 counties of the Republic of Ireland, in alphabetical order. */
export const COUNTIES = [
  "carlow",
  "cavan",
  "clare",
  "cork",
  "donegal",
  "dublin",
  "galway",
  "kerry",
  "kildare",
  "kilkenny",
  "laois",
  "leitrim",
  "limerick",
  "longford",
  "louth",
  "mayo",
  "meath",
  "monaghan",
  "offaly",
  "roscommon",
  "sligo",
  "tipperary",
  "waterford",
  "westmeath",
  "wexford",
  "wicklow",
] as const;

export type County = (typeof COUNTIES)[number];

export const COUNTY_OPTIONS: ReadonlyArray<{ value: County; label: string }> =
  COUNTIES.map((value) => ({
    value,
    label: value.charAt(0).toUpperCase() + value.slice(1),
  }));
