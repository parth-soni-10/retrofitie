import berImpactRaw from "../../../config/ber-impact.json";
import costsRaw from "../../../config/costs.json";
import eligibilityRaw from "../../../config/eligibility.json";
import grantsRaw from "../../../config/grants.json";
import metaRaw from "../../../config/meta.json";
import planRaw from "../../../config/plan.json";
import stackingRaw from "../../../config/stacking.json";
import {
  berImpactFile,
  costsFile,
  eligibilityFile,
  grantsFile,
  metaEntry,
  planFile,
  stackingFile,
} from "./schema";

/**
 * The single place the app reads config from.
 *
 * Validation happens once at module load. If a config file is malformed the
 * app refuses to render rather than showing a half-parsed figure — the whole
 * point of the config layer is that a wrong number cannot reach a user.
 */
export const config = {
  grants: grantsFile.parse(grantsRaw),
  costs: costsFile.parse(costsRaw),
  berImpact: berImpactFile.parse(berImpactRaw),
  eligibility: eligibilityFile.parse(eligibilityRaw),
  meta: metaEntry.parse(metaRaw),
  plan: planFile.parse(planRaw),
  stacking: stackingFile.parse(stackingRaw),
} as const;

export { UNVERIFIED_AMOUNT_COPY } from "./copy";
export { ruleNeedsThreshold } from "./schema";

export type {
  BerImpactEntry,
  CostEntry,
  EligibilityEntry,
  EligibilityRule,
  GrantEntry,
  HomeType,
  MetaEntry,
  PlanConfig,
  PlanStepConfig,
  StackingEntry,
} from "./schema";
