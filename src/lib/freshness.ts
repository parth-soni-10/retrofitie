/** The hard limit enforced by the config gate before a build can ship. */
export const MAX_DATA_AGE_DAYS = 90;

export type FreshnessState = "current" | "overdue" | "unknown";

/**
 * Whole days between an ISO date and the current UTC day. The date-only input
 * keeps this deterministic; a future date is treated as zero days old.
 */
export function daysSinceIsoDate(
  isoDate: string,
  now = new Date(),
): number | null {
  const then = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(then)) return null;

  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );

  return Math.max(0, Math.floor((today - then) / 86_400_000));
}

export function freshnessState(days: number | null): FreshnessState {
  if (days === null) return "unknown";
  return days > MAX_DATA_AGE_DAYS ? "overdue" : "current";
}

export function freshnessLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}
