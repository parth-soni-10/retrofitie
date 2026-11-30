import type { BerImpactEntry } from "@/lib/config";
import type { PlanBer } from "./types";

const PENDING: PlanBer = { status: "pending" };

/**
 * A BER and bill estimate, in the only two states that exist: a checked range,
 * or none yet. All four figures have to be real: a band movement with no
 * percentage is half an answer, not an estimate.
 */
export function berFor(entry: BerImpactEntry | undefined): PlanBer {
  if (!entry || entry.status !== "VERIFIED") return PENDING;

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
    method: entry.method,
    checked: entry.lastVerified,
  };
}
