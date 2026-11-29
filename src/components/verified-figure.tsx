import { UNVERIFIED_AMOUNT_COPY } from "@/lib/config";
import { formatEur, formatIsoDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type VerifiedFigureProps = {
  amountEur: number | null;
  status: "NEEDS_VERIFICATION" | "VERIFIED";
  unit?: string | null;
  sourceUrl: string | null;
  lastVerified: string;
  sourceLabel?: string;
  className?: string;
};

/**
 * Every euro figure in the app renders through this component. A number cannot
 * appear without its source and verification date, and an unverified figure
 * cannot appear at all.
 */
export function VerifiedFigure({
  amountEur,
  status,
  unit,
  sourceUrl,
  lastVerified,
  sourceLabel = "SEAI",
  className,
}: VerifiedFigureProps) {
  const verified = status === "VERIFIED" && amountEur !== null;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {verified ? (
        <span className="font-display text-2xl font-semibold tabular-nums text-ink">
          {formatEur(amountEur)}
          {unit ? (
            <span className="ml-2 font-mono text-xs font-normal uppercase tracking-widest text-muted">
              {unit}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="font-mono text-xs uppercase tracking-[0.12em] text-heat">
          {UNVERIFIED_AMOUNT_COPY}
        </span>
      )}

      <p className="font-mono text-[0.6875rem] leading-relaxed text-muted">
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-heat"
          >
            Source: {sourceLabel}
          </a>
        ) : (
          <span>Source not recorded</span>
        )}
        <span aria-hidden="true"> / </span>
        <span>
          Verified{" "}
          <time dateTime={lastVerified}>{formatIsoDate(lastVerified)}</time>
        </span>
      </p>
    </div>
  );
}
