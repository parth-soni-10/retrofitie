import type { BerImpactEntry } from "@/lib/config";
import type { PlanBer } from "./types";

const NONE: PlanBer = { status: "none" };
const PENDING: PlanBer = { status: "pending" };

/**
 * A BER and bill estimate: a checked range, an entry still being verified, or
 * no BER entry for the measure. All four figures have to be real: a band
 * movement with no percentage is half an answer, not an estimate.
 */
export function berFor(entry: BerImpactEntry | undefined): PlanBer {
  if (!entry) return NONE;
  if (entry.status !== "VERIFIED") return PENDING;

  const [bandLow, bandHigh] = entry.bandSteps;
  const [savingLow, savingHigh] = entry.annualSavingPercent;
  if (
    bandLow === null ||
    bandHigh === null ||
    savingLow === null ||
    savingHigh === null
  ) {
    return PENDING;
  }

  return {
    status: "estimate",
    bandLow,
    bandHigh,
    savingLow,
    savingHigh,
  };
}
