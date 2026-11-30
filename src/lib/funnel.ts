import { track } from "@vercel/analytics";

/**
 * Funnel measurement.
 *
 * No cookies and no identifiers: the event name is the whole payload, and the
 * step id is part of it, so the counts are readable without custom properties.
 * Vercel Analytics only records on a Vercel deployment; anywhere else this is a
 * no-op.
 */

export type FunnelAction = "view" | "complete" | "finish";

export function funnelEventName(action: FunnelAction, stepId: string): string {
  return `funnel_${action}_${stepId}`;
}

export function trackStep(action: FunnelAction, stepId: string): void {
  track(funnelEventName(action, stepId));
}
