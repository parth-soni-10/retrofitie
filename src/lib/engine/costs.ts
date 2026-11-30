import type { CostEntry, HomeType } from "@/lib/config";
import type { PlanCost } from "./types";

const PENDING: PlanCost = { status: "pending" };
const NONE: PlanCost = { status: "none" };

/**
 * The installed cost for one measure in one home type.
 *
 * A published median is the checked figure and wins over a stored range. If
 * the source publishes any median for the entry, ranges are drafts and are not
 * used, even for a home type the median does not cover. That keeps an
 * unverified range out of the total. A range is only used when the entry has no
 * published median at all. There is no fallback to another house type and no
 * default, because either would be a number we made up.
 */
export function costFor(
  entry: CostEntry | undefined,
  homeType: HomeType | undefined,
): PlanCost {
  if (!entry) return NONE;
  if (!homeType || entry.status !== "VERIFIED") return PENDING;

  const median = entry.medianByHomeType?.[homeType];
  if (median !== null && median !== undefined) {
    return {
      status: "checked",
      low: median,
      high: median,
      checked: entry.lastVerified,
      median: true,
    };
  }

  const hasMedian = Object.values(entry.medianByHomeType ?? {}).some(
    (amount) => amount !== null && amount !== undefined,
  );
  if (hasMedian) return NONE;

  const [low, high] = entry.costRangeEur[homeType];
  if (low !== null && high !== null) {
    return {
      status: "checked",
      low,
      high,
      checked: entry.lastVerified,
      median: false,
    };
  }

  // A range with one end filled is a check in progress. An entry with no
  // figure at all for this home type has no published median to wait for.
  return low !== null || high !== null ? PENDING : NONE;
}
