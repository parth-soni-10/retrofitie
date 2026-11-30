import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { StructuredData, faqJsonLd } from "@/components/structured-data";
import { ButtonLink } from "@/components/ui/button";
import { VerifiedFigure } from "@/components/verified-figure";
import { config, type GrantEntry, type StackingEntry } from "@/lib/config";
import { formatEur, formatIsoDate } from "@/lib/format";
import {
  GRANT_KIND_LABELS,
  costEntryFor,
  grantAmountLabel,
  grantById,
  grantPageTitle,
  grantPath,
  grantPendingLabel,
  grantSourceLabel,
  pendingRuleCount,
  planNeighbours,
  planStepFor,
  ruleIsPending,
  ruleSetFor,
  stackingFor,
  verifiedAmountRows,
  verifiedCostRows,
} from "@/lib/grants";
import {
  absoluteUrl,
  DISCLAIMER,
  OG_IMAGE,
  SITE,
  WEBSITE_ID,
} from "@/lib/site";

const frame = "mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16";

const KIND_NOTES: Record<GrantEntry["kind"], string> = {
  grant: "A payment towards the cost of the work, subject to SEAI approval.",
  scheme:
    "A route through the process rather than a fixed payment for a single measure.",
  finance: "Repayable support: you borrow the money and pay it back.",
  cost_only: "A cost you pay, not a grant. It belongs in the total.",
};

type Props = {
  params: Promise<{ grantId: string }>;
};

type AmountKind = "range" | "cap" | "figure";

function amountAnswer(
  entry: GrantEntry,
  amount: string | null,
  amountKind: AmountKind,
): string {
  if (amount) {
    const unit = entry.unit ? ` ${entry.unit}` : "";

    if (amount.startsWith("From ")) {
      return `The last checked figures start at ${amount.slice(5)}${unit}. They vary by home type. They are references, not quotes, and SEAI decides the final amount.`;
    }

    const copied = `The last checked ${amountKind} is ${amount}${unit}.`;

    if (amountKind === "range") {
      return `${copied} The lower end is the lower published route amount and the higher end is the higher route amount. The route and home type decide which applies. It is a reference, not a quote, and SEAI decides the final amount.`;
    }

    if (entry.kind === "finance") {
      return `${copied} This is a borrowing limit, not a grant. The lender sets the rate, term and approval.`;
    }

    if (amountKind === "cap") {
      return `${copied} It is a ceiling, not a fixed payment. It is a reference, not a quote, and SEAI decides the final amount.`;
    }

    return `${copied} It is a reference, not a quote, and SEAI decides the final amount.`;
  }

  if (entry.kind === "cost_only") {
    return "The typical cost is still being checked. RetrofitIE does not publish a cost until it has a source and a quoted figure.";
  }

  if (entry.kind === "finance") {
    return "The rate is still being checked. RetrofitIE does not publish a rate until it has a source and a quoted figure. The loan is repaid, not granted.";
  }

  if (entry.kind === "scheme") {
    return "A single amount is not published for this route yet. The scheme terms are still being checked against the source.";
  }

  return "The grant amount is still being checked against SEAI. Until it is confirmed, this page does not publish a number, and the planner leaves it out of any total.";
}

function amountNote(
  entry: GrantEntry,
  amountKind: AmountKind,
  amountVerified: boolean,
): string {
  if (amountVerified) {
    if (amountKind === "range") {
      return "These are the published caps for the lower and higher route, not a quote range. The route and home type decide which applies; SEAI decides the final amount.";
    }
    if (entry.kind === "finance") {
      return "This is the maximum you can borrow, not a grant. The lender sets the rate, term and approval.";
    }
    if (amountKind === "cap") {
      return "A cap is a ceiling, not a fixed payment. SEAI decides the final amount, which can be lower.";
    }
    return "Every figure shown is what we last read from the source. None is a quote or an approval.";
  }

  if (entry.status === "VERIFIED" && entry.kind === "scheme") {
    return "This route has no single amount. The grant values depend on the measures and the home type, and a One Stop Shop deducts them from the works.";
  }
  if (entry.status === "VERIFIED" && entry.kind === "cost_only") {
    return "This is a cost, not a grant. It appears in your total rather than coming off it.";
  }
  if (entry.kind === "cost_only") {
    return "This is a cost, not a grant. It appears in your total rather than coming off it.";
  }
  if (entry.kind === "finance") {
    return "This is a loan, not a grant. You repay it over the term your lender sets.";
  }
  return "No number is published until it has a source and a quoted figure. Meanwhile the planner leaves it out of totals.";
}

function stackingAnswer(entry: StackingEntry): string {
  if (entry.status !== "VERIFIED" || entry.rule === null) {
    return `${entry.label}. The exact rule is still being checked, so the planner does not deduct both amounts blindly.`;
  }

  if (entry.rule === "stackable") {
    return `${entry.label}. The rule is recorded as stackable.`;
  }

  return `${entry.label}. The rule is a combined cap of ${
    entry.capEur === null ? "an unchecked amount" : formatEur(entry.capEur)
  }.`;
}

export function generateStaticParams() {
  return config.grants.map((entry) => ({ grantId: entry.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { grantId } = await params;
  const entry = grantById(grantId);

  if (!entry) {
    return { title: "Support not found", robots: { index: false } };
  }

  const title = grantPageTitle(entry);

  return {
    title,
    description: entry.description,
    alternates: { canonical: absoluteUrl(grantPath(entry.id)) },
    openGraph: {
      type: "article",
      locale: "en_IE",
      siteName: SITE.name,
      title,
      description: entry.description,
      url: absoluteUrl(grantPath(entry.id)),
      images: [OG_IMAGE],
    },
  };
}

export default async function GrantPage({ params }: Props) {
  const { grantId } = await params;
  const entry = grantById(grantId);
  if (!entry) notFound();

  const ruleSet = ruleSetFor(entry);
  const pending = pendingRuleCount(ruleSet);
  const rulesVerified = ruleSet?.status === "VERIFIED" && pending === 0;
  const amount = grantAmountLabel(entry);
  const amountRows = verifiedAmountRows(entry);
  const amountVerified = amount !== null;
  const amountIsRange = Object.values(entry.amountRangeByHomeType ?? {}).some(
    ([low, high]) => low !== null && high !== null,
  );
  const amountKind: AmountKind = amountIsRange
    ? "range"
    : entry.amountType === "cap"
      ? "cap"
      : "figure";
  const step = planStepFor(entry.id);
  const { previous, next } = planNeighbours(entry.id);
  const previousGrant = previous ? grantById(previous.grantId) : undefined;
  const nextGrant = next ? grantById(next.grantId) : undefined;
  const costEntry = costEntryFor(entry.id);
  const costRows = verifiedCostRows(costEntry);
  const costIsMedian =
    costRows.length > 0 && costRows.every((row) => row.median !== null);
  const routeCostRange = amountIsRange && costRows.length > 0 && !costIsMedian;
  const figureStatus = amountVerified
    ? "Checked"
    : entry.status === "VERIFIED"
      ? entry.kind === "scheme"
        ? "No single amount"
        : entry.kind === "cost_only"
          ? "You pay"
          : "Pending"
      : "Pending";
  const stacking = stackingFor(entry.id);

  const related = config.grants
    .filter((item) => item.kind === entry.kind && item.id !== entry.id)
    .slice(0, 6);

  const faqs: FaqItem[] = [
    {
      question: `What is ${entry.name}?`,
      answer: entry.description,
    },
    {
      question: `How much is ${entry.name}?`,
      answer: amountAnswer(entry, amount, amountKind),
    },
    {
      question: `Who may qualify for ${entry.name}?`,
      answer: `${entry.eligibility.summary}${
        rulesVerified
          ? " Every threshold in the rule set has been checked against the source."
          : " Some thresholds are still being checked against SEAI, so this page cannot confirm a match."
      }`,
    },
    {
      question: `Does RetrofitIE approve ${entry.name}?`,
      answer:
        "No. RetrofitIE is an independent planning tool. It is not SEAI and cannot approve a grant, and no page here is an application.",
    },
    {
      question: `Where does ${entry.name} sit in the plan?`,
      answer: step
        ? `The plan places it at step ${step.order} of ${config.plan.steps.length}. The order follows building physics: fabric first, heat pump last.`
        : "It is not a fixed step in the plan. The planner treats it as a route or a way to pay for the work rather than a measure in the sequence.",
    },
  ];

  if (stacking) {
    faqs.push({
      question: `Can ${entry.name} be combined with other grants?`,
      answer: stackingAnswer(stacking),
    });
  }

  const path = grantPath(entry.id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Grants",
            item: absoluteUrl("/grants"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: entry.name,
            item: absoluteUrl(path),
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": absoluteUrl(path),
        url: absoluteUrl(path),
        name: grantPageTitle(entry),
        description: entry.description,
        inLanguage: "en-IE",
        isPartOf: { "@id": WEBSITE_ID },
      },
      faqJsonLd(faqs),
    ],
  };

  const note = amountNote(entry, amountKind, amountVerified);
  const amountHeading = amountVerified
    ? amountKind === "range"
      ? "Checked range"
      : amountKind === "cap"
        ? "Checked cap"
        : amountRows.length > 0
          ? "Checked figures"
          : "Checked figure"
    : "Figure status";

  const costLabel =
    entry.kind === "cost_only"
      ? "Typical cost"
      : entry.kind === "finance"
        ? "Repayable"
        : entry.kind === "scheme"
          ? "Route"
          : entry.standalone
            ? "Installed, before grants"
            : "Top-up";

  return (
    <article className={frame}>
      <StructuredData data={jsonLd} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/grants", label: "Grants" },
          { label: entry.name },
        ]}
      />

      <header className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="label">{GRANT_KIND_LABELS[entry.kind]}</p>
            <p className="label tabular-nums">
              Last checked {formatIsoDate(entry.lastVerified)}
            </p>
          </div>

          <h1 className="mt-5 max-w-[24ch] text-[2rem] leading-[0.98] text-ink sm:text-[3rem]">
            {entry.name}
          </h1>

          <p className="mt-5 max-w-2xl text-[1rem] leading-relaxed text-muted">
            {entry.description}
          </p>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
            {KIND_NOTES[entry.kind]}
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="border border-line bg-raised px-5 py-5">
            <p className="label">{amountHeading}</p>
            <div className="mt-4">
              <VerifiedFigure
                amountLabel={amount}
                rows={amountRows}
                unit={entry.unit}
                sourceUrl={entry.sourceUrl}
                lastVerified={entry.lastVerified}
                sourceLabel={grantSourceLabel(entry.sourceUrl)}
                pendingLabel={grantPendingLabel(entry)}
              />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              {note}
            </p>
          </div>
        </div>
      </header>

      <div className="mt-14 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-8">
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-xl text-ink sm:text-2xl">Who may qualify</h2>
              <span
                className={
                  rulesVerified ? "label text-cold" : "label text-heat"
                }
              >
                {rulesVerified ? "Rules checked" : "Partly checked"}
              </span>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              {entry.eligibility.summary}
            </p>

            {pending > 0 ? (
              <p className="mt-4 border-l-2 border-heat pl-4 text-sm leading-relaxed text-muted">
                {pending === 1
                  ? "One threshold is still being checked against SEAI."
                  : `${pending} thresholds are still being checked against SEAI.`}{" "}
                The planner reports an unverified threshold as unclear rather
                than a pass.
              </p>
            ) : null}

            {ruleSet ? (
              <ul className="mt-6 border-t border-line">
                {ruleSet.rules.map((rule) => {
                  const pendingRule = ruleIsPending(rule);

                  return (
                    <li key={rule.id} className="border-b border-line py-4">
                      <p className="max-w-2xl text-sm leading-relaxed text-ink">
                        {rule.explanation}
                      </p>
                      <p
                        className={
                          pendingRule ? "label mt-2 text-heat" : "label mt-2"
                        }
                      >
                        {rule.type === "always"
                          ? "Applies to every home"
                          : pendingRule
                            ? "Threshold being verified"
                            : "Threshold recorded"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            <p className="mt-4 max-w-xl text-xs leading-relaxed text-muted">
              These are the checks the planner applies to your answers. A match
              is not approval. SEAI decides, and most grants need approval
              before work starts.
            </p>
          </section>

          <section className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-xl text-ink sm:text-2xl">
                {costIsMedian ? "SEAI median cost" : "What it may cost"}
              </h2>
              <span className="label">
                {costIsMedian ? "Published median" : costLabel}
              </span>
            </div>

            {entry.kind === "finance" ? (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                This is repayable borrowing. The rate, term and lender are set
                by the participating lender, not by RetrofitIE. The planner does
                not deduct a loan from the cost of the work.
              </p>
            ) : entry.kind === "scheme" ? (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                This is a route through the process, not a single priced
                measure. The planner shows it as a route rather than a line with
                a cost figure.
              </p>
            ) : !entry.standalone ? (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                This is a top-up measure. It comes off a job you are already
                doing, so it carries no standalone cost figure. The planner does
                not add a separate step for it.
              </p>
            ) : costRows.length > 0 ? (
              <>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                  {costEntry?.description ??
                    "Typical installed cost before any grant, from checked sources."}{" "}
                  {costIsMedian
                    ? "SEAI publishes a median installed cost for this measure. The median is a typical figure, not a quote. Only this published median is added to your total; an unverified range is left out."
                    : "A range is not a quote."}
                </p>
                <table className="mt-6 w-full border-collapse text-left">
                  <caption className="sr-only">
                    {costIsMedian
                      ? `SEAI median ${(costEntry?.name ?? entry.name).toLowerCase()} cost by house type`
                      : `Typical ${(costEntry?.name ?? entry.name).toLowerCase()} cost by house type`}
                  </caption>
                  <thead>
                    <tr className="border-b border-line">
                      <th scope="col" className="label py-3 pr-4">
                        House type
                      </th>
                      {costIsMedian ? (
                        <th scope="col" className="label py-3 text-right">
                          SEAI median
                        </th>
                      ) : (
                        <>
                          <th scope="col" className="label py-3 pr-4 text-right">
                            {routeCostRange ? "Lower route" : "Low"}
                          </th>
                          <th scope="col" className="label py-3 text-right">
                            {routeCostRange ? "Higher route" : "High"}
                          </th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {costRows.map((row) => (
                      <tr key={row.homeType} className="border-b border-line">
                        <th
                          scope="row"
                          className="py-3 pr-4 text-sm font-normal text-ink"
                        >
                          {row.label}
                        </th>
                        {costIsMedian ? (
                          <td className="py-3 text-right font-mono text-sm tabular-nums text-ink">
                            {row.median === null ? "Not published" : formatEur(row.median)}
                          </td>
                        ) : (
                          <>
                            <td className="py-3 pr-4 text-right font-mono text-sm tabular-nums text-ink">
                              {row.low === null ? "Not published" : formatEur(row.low)}
                            </td>
                            <td className="py-3 text-right font-mono text-sm tabular-nums text-ink">
                              {row.high === null ? "Not published" : formatEur(row.high)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Last checked{" "}
                  {formatIsoDate(costEntry?.lastVerified ?? entry.lastVerified)}
                  . {costIsMedian
                    ? "This is the published SEAI median, not a quote. A median moves with the sample, the house and the contractor."
                    : routeCostRange
                      ? "The lower and higher ends are the published medians for the two routes, not a quote range. The route, house and contractor decide the final price."
                      : "Ranges move with the house, the contractor and what the work turns up."}
                </p>
              </>
            ) : (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                {entry.kind === "cost_only"
                  ? "The typical cost is still being checked. The planner keeps this in your total as a cost rather than a grant."
                  : "No current installed cost is published for this measure. Ask a registered contractor for a quote; the planner leaves the total incomplete rather than inventing a figure."}
              </p>
            )}
          </section>

          <section className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-xl text-ink sm:text-2xl">
                Where it sits in the plan
              </h2>
              <span className="label">
                {step
                  ? `Step ${step.order} of ${config.plan.steps.length}`
                  : "Not a fixed step"}
              </span>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              {step
                ? "The plan is ordered by building physics: fabric first, heat pump last. A step that depends on a wall type or an earlier grant appears only when the answers fit its route."
                : "This support is not one of the plan steps. The planner treats it as a route or a way to pay for the work, not as a measure in the sequence."}
            </p>

            {step ? (
              <dl className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
                <div className="bg-ground px-4 py-4">
                  <dt className="label">Before it</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-ink">
                    {previousGrant ? (
                      <Link
                        href={grantPath(previousGrant.id)}
                        className="underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
                      >
                        {previousGrant.name}
                      </Link>
                    ) : (
                      "Nothing. This is the first step."
                    )}
                  </dd>
                </div>
                <div className="bg-ground px-4 py-4">
                  <dt className="label">After it</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-ink">
                    {nextGrant ? (
                      <Link
                        href={grantPath(nextGrant.id)}
                        className="underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
                      >
                        {nextGrant.name}
                      </Link>
                    ) : (
                      "Nothing. This is the last step."
                    )}
                  </dd>
                </div>
              </dl>
            ) : null}
          </section>

          <section className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-xl text-ink sm:text-2xl">
                Questions about this support
              </h2>
              <span className="label tabular-nums">{faqs.length} answers</span>
            </div>
            <div className="mt-4 max-w-3xl">
              <FaqList items={faqs} />
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4">
          <div>
            <p className="label">At a glance</p>
            <dl className="mt-3 divide-y divide-line border-y border-line">
              {[
                ["Type", GRANT_KIND_LABELS[entry.kind]],
                ["Unit", entry.unit ?? "Not recorded"],
                [
                  "Plan",
                  step
                    ? `Step ${step.order} of ${config.plan.steps.length}`
                    : "Route or finance",
                ],
                ["Amount", figureStatus],
                ["Last checked", formatIsoDate(entry.lastVerified)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 py-3"
                >
                  <dt className="label">{label}</dt>
                  <dd className="text-right text-sm text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-8 border border-line px-4 py-4">
            <p className="label">Source</p>
            {entry.sourceUrl ? (
              <a
                href={entry.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block break-all text-sm text-cold underline decoration-line underline-offset-4 transition-colors hover:decoration-cold"
              >
                {grantSourceLabel(entry.sourceUrl)}
                <span aria-hidden="true"> ↗</span>
              </a>
            ) : (
              <p className="mt-2 text-sm text-muted">No source recorded.</p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Last checked {formatIsoDate(entry.lastVerified)}.
            </p>

            {entry.sourceQuote ? (
              <details className="mt-3">
                <summary className="label cursor-pointer">
                  Quoted wording
                </summary>
                <blockquote className="mt-2 border-l border-line pl-3 text-xs leading-relaxed text-muted">
                  {entry.sourceQuote}
                </blockquote>
              </details>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                No quoted wording is stored for this entry.
              </p>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-xl text-ink sm:text-2xl">
              Other {GRANT_KIND_LABELS[entry.kind].toLowerCase()} supports
            </h2>
            <Link
              href="/grants"
              className="label rounded-sm transition-colors hover:text-ink"
            >
              All supports
            </Link>
          </div>
          <ul className="border-t border-line">
            {related.map((item) => (
              <li key={item.id} className="border-b border-line">
                <Link
                  href={grantPath(item.id)}
                  className="group flex items-baseline justify-between gap-4 py-3"
                >
                  <span className="text-sm text-ink transition-colors group-hover:text-heat">
                    {item.name}
                  </span>
                  <span className="label shrink-0">
                    {GRANT_KIND_LABELS[item.kind]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-14 bg-heat px-6 py-10 text-ground sm:px-10">
        <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-ground">
          A short check / Two minutes
        </p>
        <h2 className="mt-4 max-w-[24ch] text-[1.8rem] leading-[1] text-ground sm:text-[2.4rem]">
          See whether this fits your house.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ground">
          The check applies the rules to your answers, then shows the whole plan
          and the order to do it in.
        </p>
        <ButtonLink
          href="/check"
          variant="secondary"
          className="mt-6 border-ground/40 text-ground before:bg-ink hover:border-ink hover:text-ground"
        >
          Start the check
          <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </section>

      <p className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">
        {DISCLAIMER}{" "}
        <Link
          href="/disclaimer"
          className="text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
        >
          Read the full disclaimer
        </Link>
        .
      </p>
    </article>
  );
}
