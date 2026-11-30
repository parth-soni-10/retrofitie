"use client";

import { useSyncExternalStore } from "react";
import { formatIsoDate } from "@/lib/format";
import {
  daysSinceIsoDate,
  freshnessLabel,
  freshnessState,
} from "@/lib/freshness";
import { cn } from "@/lib/utils";

/**
 * The date is rendered on the server. The relative age is added after mount so
 * a static page cannot claim it is fresher than it is.
 */
const subscribe = () => () => {};

export function DataFreshness({ lastVerified }: { lastVerified: string }) {
  const age = useSyncExternalStore(
    subscribe,
    () => daysSinceIsoDate(lastVerified),
    () => null,
  );

  const state = freshnessState(age);
  const relative = freshnessLabel(age);

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          state === "overdue"
            ? "bg-heat"
            : state === "current"
              ? "bg-cold"
              : "bg-muted",
        )}
      />
      <span className="label text-ink">
        SEAI data checked{" "}
        <time dateTime={lastVerified}>{formatIsoDate(lastVerified)}</time>
      </span>
      {relative ? (
        <span className={cn("label", state === "overdue" && "text-heat")}>
          / {relative}
          {state === "overdue" ? " / refresh due" : ""}
        </span>
      ) : null}
    </p>
  );
}
