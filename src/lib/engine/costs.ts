import type { CostEntry, HomeType } from "@/lib/config";
import type { PlanCost } from "./types";

const PENDING: PlanCost = { status: "pending" };

/**
 * The installed cost for one measure in one home type.
 *
 * A range is returned only when the entry is verified and both ends are real.
 * There is no fallback to another house type and no default, because either
 * would be a number we made up.
 */
export function costFor(
  entry: CostEntry | undefined,
  homeType: HomeType | undefined,
): PlanCost {
  if (!entry || !homeType || entry.status !== "VERIFIED") return PENDING;

  const range = entry.costRangeEur[homeType];
  if (!range) return PENDING;

  const [low, high] = range;
  if (low === null || high === null) return PENDING;

  return { status: "range", low, high, checked: entry.lastVerified };
}
