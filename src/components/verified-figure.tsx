import { UNVERIFIED_AMOUNT_COPY } from "@/lib/config";
import { formatIsoDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type VerifiedFigureRow = {
  label: string;
  amountLabel: string;
};

type VerifiedFigureProps = {
  amountLabel: string | null;
  /** A per-home-type set of figures, shown instead of one large number. */
  rows?: readonly VerifiedFigureRow[];
  unit?: string | null;
  sourceUrl: string | null;
  lastVerified: string;
  sourceLabel?: string;
  className?: string;
  /** Copy shown when the figure is not verified. */
  pendingLabel?: string;
};

/**
 * Every checked figure renders through this component. Callers pass null for
 * an unverified figure, so a number cannot appear without its source and date.
 */
export function VerifiedFigure({
  amountLabel,
  rows,
  unit,
  sourceUrl,
  lastVerified,
  sourceLabel = "SEAI",
  className,
  pendingLabel,
}: VerifiedFigureProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {rows && rows.length > 0 ? (
        <dl className="flex flex-col gap-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-4 border-b border-line pb-2 last:border-0 last:pb-0"
            >
              <dt className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                {row.label}
              </dt>
              <dd className="font-mono text-sm tabular-nums text-ink">
                {row.amountLabel}
              </dd>
            </div>
          ))}
        </dl>
      ) : amountLabel !== null ? (
        <span className="font-display text-2xl font-semibold tabular-nums text-ink">
          {amountLabel}
          {unit ? (
            <span className="ml-2 font-mono text-xs font-normal uppercase tracking-widest text-muted">
              {unit}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="font-mono text-xs uppercase tracking-[0.12em] text-heat">
          {pendingLabel ?? UNVERIFIED_AMOUNT_COPY}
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
