import {
  config,
  ruleNeedsThreshold,
  type CostEntry,
  type EligibilityEntry,
  type EligibilityRule,
  type GrantEntry,
  type HomeType,
  type PlanStepConfig,
  type StackingEntry,
} from "@/lib/config";
import { costFor } from "@/lib/engine/costs";
import { formatEur } from "@/lib/format";

export const GRANT_KIND_LABELS: Record<GrantEntry["kind"], string> = {
  grant: "Grant",
  scheme: "Scheme",
  finance: "Loan",
  cost_only: "You pay",
};

const HOME_TYPES: readonly HomeType[] = [
  "detached",
  "semi_detached",
  "mid_terrace",
  "end_terrace",
  "apartment",
  "other",
];

const HOME_TYPE_LABELS: Record<HomeType, string> = {
  detached: "Detached",
  semi_detached: "Semi-detached",
  mid_terrace: "Mid-terrace",
  end_terrace: "End of terrace",
  apartment: "Apartment or duplex",
  other: "Something else",
};

export function grantPath(grantId: string): string {
  return `/grants/${grantId}`;
}

export function grantById(grantId: string): GrantEntry | undefined {
  return config.grants.find((entry) => entry.id === grantId);
}

/** The page title, shared by metadata and the WebPage JSON-LD node. */
export function grantPageTitle(entry: GrantEntry): string {
  if (entry.kind === "cost_only") {
    return `${entry.name}: what it is and what it costs`;
  }
  if (entry.kind === "finance") {
    return `${entry.name}: eligibility and repayments`;
  }
  return `${entry.name}: eligibility and support`;
}

/**
 * The checked amount for one home type as a [low, high] pair, or null.
 * A fixed amount is a single point; a route-dependent cap keeps both ends.
 */
export function grantAmountRangeFor(
  entry: GrantEntry,
  homeType?: HomeType | null,
): [number, number] | null {
  if (!homeType) return null;

  const published = entry.amountRangeByHomeType?.[homeType];
  if (published) {
    const [low, high] = published;
    if (low !== null && high !== null) return [low, high];
  }

  const amount = entry.amountByHomeType?.[homeType] ?? entry.amountEur;
  return amount === null || amount === undefined ? null : [amount, amount];
}

/** True when a verified entry has at least one checked euro figure. */
export function hasVerifiedAmount(entry: GrantEntry): boolean {
  if (entry.status !== "VERIFIED") return false;
  return HOME_TYPES.some(
    (homeType) => grantAmountRangeFor(entry, homeType) !== null,
  );
}

/**
 * The checked figure, or null when the entry is not verified. Without a home
 * type, a per-type fixed amount shows its lowest figure so a list row cannot
 * overstate it; a per-type cap shows its highest ceiling.
 */
export function grantAmountLabel(
  entry: GrantEntry,
  homeType?: HomeType | null,
): string | null {
  if (!hasVerifiedAmount(entry)) return null;

  if (homeType) {
    const range = grantAmountRangeFor(entry, homeType);
    if (!range) return null;
    if (range[0] === range[1]) {
      return entry.amountType === "cap"
        ? `Up to ${formatEur(range[0])}`
        : formatEur(range[0]);
    }
    return `${formatEur(range[0])} to ${formatEur(range[1])}`;
  }

  const ranges = HOME_TYPES.flatMap((type) => {
    const range = grantAmountRangeFor(entry, type);
    return range ? [range] : [];
  });
  if (ranges.length === 0) return null;

  const low = Math.min(...ranges.map(([value]) => value));
  const high = Math.max(...ranges.map(([, value]) => value));

  if (entry.amountRangeByHomeType) {
    return `${formatEur(low)} to ${formatEur(high)}`;
  }
  if (entry.amountType === "cap") return `Up to ${formatEur(high)}`;
  return low === high ? formatEur(low) : `From ${formatEur(low)}`;
}

/** Long copy for a figure that is still being checked or is not a single sum. */
export function grantPendingLabel(entry: GrantEntry): string {
  if (entry.status === "VERIFIED" && entry.kind === "cost_only") {
    return "You pay for this; it is not a grant";
  }
  if (entry.status === "VERIFIED" && entry.kind === "scheme") {
    return "No single amount; the route is checked";
  }
  if (entry.kind === "cost_only") {
    return "Typical cost being updated, check SEAI";
  }
  if (entry.kind === "finance") {
    return "Rate being updated, check gov.ie";
  }
  if (entry.kind === "scheme") {
    return "Scheme amount being updated, check SEAI";
  }
  return "Grant amount being updated, check SEAI";
}

/** A short version for dense list rows. */
export function grantPendingShortLabel(entry: GrantEntry): string {
  if (entry.status === "VERIFIED" && entry.kind === "cost_only") {
    return "You pay";
  }
  if (entry.status === "VERIFIED" && entry.kind === "scheme") {
    return "Route";
  }
  if (entry.kind === "cost_only") return "Cost pending";
  if (entry.kind === "finance") return "Rate pending";
  return "Amount pending";
}

function isDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/** Human source name for a config URL. */
export function grantSourceLabel(sourceUrl: string | null): string {
  if (!sourceUrl) return "Source";

  try {
    const host = new URL(sourceUrl).hostname.replace(/^www\./, "");
    if (isDomain(host, "seai.ie")) return "SEAI";
    if (isDomain(host, "citizensinformation.ie")) return "Citizens Information";
    if (isDomain(host, "gov.ie")) return "gov.ie";
    return host;
  } catch {
    return "Source";
  }
}

export function costEntryFor(grantId: string): CostEntry | undefined {
  return config.costs.find((entry) => entry.id === grantId);
}

export function ruleSetFor(entry: GrantEntry): EligibilityEntry | undefined {
  return config.eligibility.find(
    (item) => item.ruleSetId === entry.eligibility.ruleSetId,
  );
}

export function planStepFor(grantId: string): PlanStepConfig | undefined {
  return config.plan.steps.find((step) => step.grantId === grantId);
}

export function planNeighbours(grantId: string): {
  previous: PlanStepConfig | null;
  next: PlanStepConfig | null;
} {
  const steps = [...config.plan.steps].sort((a, b) => a.order - b.order);
  const index = steps.findIndex((step) => step.grantId === grantId);

  if (index === -1) return { previous: null, next: null };

  return {
    previous: steps[index - 1] ?? null,
    next: steps[index + 1] ?? null,
  };
}

/** A rule with no checked threshold. Answer-only rules need no threshold. */
export function ruleIsPending(rule: EligibilityRule): boolean {
  return ruleNeedsThreshold(rule) && rule.value === null;
}

/** Thresholds that still have no checked value. */
export function pendingRuleCount(entry: EligibilityEntry | undefined): number {
  if (!entry) return 0;
  return entry.rules.filter(ruleIsPending).length;
}

type VerifiedAmountRow = {
  homeType: HomeType;
  label: string;
  amountLabel: string;
};

/** Checked amounts that can be shown as a per-home-type table. */
export function verifiedAmountRows(entry: GrantEntry): VerifiedAmountRow[] {
  if (
    !hasVerifiedAmount(entry) ||
    (!entry.amountByHomeType && !entry.amountRangeByHomeType)
  ) {
    return [];
  }

  return HOME_TYPES.flatMap((homeType) => {
    const amountLabel = grantAmountLabel(entry, homeType);
    if (amountLabel === null) return [];

    return [
      {
        homeType,
        label: HOME_TYPE_LABELS[homeType],
        amountLabel,
      },
    ];
  });
}

export type VerifiedCostRow = {
  homeType: HomeType;
  label: string;
  low: number | null;
  high: number | null;
  median: number | null;
};

/** Cost rows that are safe to show: a published median or a verified range. */
export function verifiedCostRows(entry: CostEntry | undefined): VerifiedCostRow[] {
  if (!entry) return [];

  return HOME_TYPES.flatMap((homeType): VerifiedCostRow[] => {
    const cost = costFor(entry, homeType);
    if (cost.status !== "checked") return [];

    return [
      {
        homeType,
        label: HOME_TYPE_LABELS[homeType],
        low: cost.median ? null : cost.low,
        high: cost.median ? null : cost.high,
        median: cost.median ? cost.low : null,
      },
    ];
  });
}

export function stackingFor(grantId: string): StackingEntry | undefined {
  return config.stacking.find((entry) => entry.grantIds.includes(grantId));
}
