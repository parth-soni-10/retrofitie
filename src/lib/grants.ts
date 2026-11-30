import {
  config,
  type CostEntry,
  type EligibilityEntry,
  type EligibilityRule,
  type GrantEntry,
  type HomeType,
  type PlanStepConfig,
  type StackingEntry,
} from "@/lib/config";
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
 * The checked figure, or null when the entry is not verified. A percentage
 * grant is not a euro amount, so it is formatted as a percentage.
 */
export function grantAmountLabel(entry: GrantEntry): string | null {
  if (entry.status !== "VERIFIED" || entry.amountEur === null) return null;
  if (entry.amountType === "percentage") return `${entry.amountEur}%`;
  return formatEur(entry.amountEur);
}

/** Long copy for a figure that is still being checked. */
export function grantPendingLabel(entry: GrantEntry): string {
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

/** A rule with no checked threshold. `always` rules need no threshold. */
export function ruleIsPending(rule: EligibilityRule): boolean {
  return rule.type !== "always" && rule.value === null;
}

/** Thresholds that still have no checked value. */
export function pendingRuleCount(entry: EligibilityEntry | undefined): number {
  if (!entry) return 0;
  return entry.rules.filter(ruleIsPending).length;
}

type VerifiedCostRow = {
  homeType: HomeType;
  label: string;
  low: number;
  high: number;
};

/** Cost rows that are safe to show: verified entry, both ends present. */
export function verifiedCostRows(entry: CostEntry | undefined): VerifiedCostRow[] {
  if (!entry || entry.status !== "VERIFIED") return [];

  return HOME_TYPES.flatMap((homeType) => {
    const [low, high] = entry.costRangeEur[homeType];
    if (low === null || high === null) return [];

    return [
      {
        homeType,
        label: HOME_TYPE_LABELS[homeType],
        low,
        high,
      },
    ];
  });
}

export function stackingFor(grantId: string): StackingEntry | undefined {
  return config.stacking.find((entry) => entry.grantIds.includes(grantId));
}
