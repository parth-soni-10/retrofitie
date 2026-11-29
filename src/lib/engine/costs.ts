import type { CostEntry, HomeType } from "@/lib/config";
import type { MoneyRange } from "./types";

const PENDING: MoneyRange = { low: null, high: null };

/**
 * The installed cost range for one measure in one home type.
 *
 * Both ends stay null until they are verified. There is no fallback to another
 * house type and no default, because either would be a number we made up.
 */
export function rangeFor(
  entry: CostEntry | undefined,
  homeType: HomeType | undefined,
): MoneyRange {
  if (!entry || !homeType) return PENDING;

  // Numbers in an entry nobody has signed off are not better than no numbers.
  if (entry.status !== "VERIFIED") return PENDING;

  const range = entry.costRangeEur[homeType];
  if (!range) return PENDING;

  return { low: range[0], high: range[1] };
}
