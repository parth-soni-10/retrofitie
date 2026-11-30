import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { StructuredData } from "@/components/structured-data";
import { ButtonLink } from "@/components/ui/button";
import { config, type GrantEntry, type HomeType } from "@/lib/config";
import { formatEur, formatIsoDate } from "@/lib/format";
import {
  grantAmountLabel,
  grantPath,
  grantPendingShortLabel,
  hasVerifiedAmount,
  verifiedCostRows,
  type VerifiedCostRow,
} from "@/lib/grants";
import { absoluteUrl, OG_IMAGE, SITE, WEBSITE_ID } from "@/lib/site";

const frame = "mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16";

const title = "SEAI grants and supports for Irish homes";
const description =
  "Every SEAI grant, scheme and loan RetrofitIE tracks, with who may qualify, where each one fits in the retrofit plan, and the source behind every checked figure.";

const MEDIAN_COLUMNS: { label: string; types: HomeType[] }[] = [
  { label: "Detached", types: ["detached"] },
  { label: "Semi-detached or end", types: ["semi_detached", "end_terrace"] },
  { label: "Mid-terrace", types: ["mid_terrace"] },
  { label: "Apartment", types: ["apartment"] },
];

function medianFor(
  rows: readonly VerifiedCostRow[],
  types: readonly HomeType[],
): number | null {
  for (const type of types) {
    const row = rows.find((item) => item.homeType === type);
    if (row?.median !== null && row?.median !== undefined) return row.median;
  }

  return null;
}

const groups: { kind: GrantEntry["kind"]; title: string; note: string }[] = [
  {
    kind: "grant",
    title: "Grants",
    note: "Payments towards individual measures. Each one has its own eligibility rules, and most need approval before work starts.",
  },
  {
    kind: "scheme",
    title: "Schemes",
    note: "Routes through the process. They are not a fixed payment for one measure.",
  },
  {
    kind: "finance",
    title: "Loans and finance",
    note: "Repayable support. A loan is not a grant, and it has to be paid back.",
  },
  {
    kind: "cost_only",
    title: "Costs you pay",
    note: "Costs the plan includes because they come out of your pocket. They are not grants.",
  },
];

export const metadata: Metadata = {
  title: "Grants and supports",
  description,
  alternates: { canonical: absoluteUrl("/grants") },
  openGraph: {
    type: "website",
    locale: "en_IE",
    siteName: SITE.name,
    title,
    description,
    url: absoluteUrl("/grants"),
    images: [OG_IMAGE],
  },
};

export default function GrantsPage() {
  const confirmed = config.grants.filter(hasVerifiedAmount).length;
  const medianCosts = config.costs
    .map((entry) => ({ entry, rows: verifiedCostRows(entry) }))
    .filter(({ rows }) => rows.some((row) => row.median !== null));

  const grouped = groups
    .map((group) => ({
      ...group,
      entries: config.grants.filter((entry) => entry.kind === group.kind),
    }))
    .filter((group) => group.entries.length > 0);
  const allEntries = grouped.flatMap((group) => group.entries);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": absoluteUrl("/grants"),
        url: absoluteUrl("/grants"),
        name: title,
        description,
        inLanguage: "en-IE",
        isPartOf: { "@id": WEBSITE_ID },
      },
      {
        "@type": "ItemList",
        name: "SEAI grants and supports",
        numberOfItems: allEntries.length,
        itemListElement: allEntries.map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: entry.name,
          url: absoluteUrl(grantPath(entry.id)),
        })),
      },
    ],
  };

  return (
    <div className={frame}>
      <StructuredData data={jsonLd} />

      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "Grants" }]} />

      <header className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="label">Grants and supports</p>
          <p className="label tabular-nums">
            Config {config.meta.configVersion} / Checked{" "}
            {formatIsoDate(config.meta.lastVerified)}
          </p>
        </div>

        <h1 className="mt-6 max-w-[18ch] text-[2rem] leading-[0.98] text-ink sm:text-[3rem]">
          Every support, and who it is for.
        </h1>

        <p className="mt-5 max-w-2xl text-[0.95rem] leading-relaxed text-muted">
          A grant list tells you what exists. Each page here adds the part that
          matters: the rules the planner checks, where the support sits in the
          order of work, and the source behind the figure. Amounts are ranges or
          reference figures, never quotes.
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3">
          {[
            ["Supports tracked", String(config.grants.length)],
            ["Single amounts published", `${confirmed} / ${config.grants.length}`],
            ["Rule sets", String(config.eligibility.length)],
          ].map(([label, value]) => (
            <div key={label} className="bg-ground px-4 py-4">
              <dt className="label tracking-[0.08em] sm:tracking-[0.14em]">
                {label}
              </dt>
              <dd className="mt-2 font-mono text-xl tabular-nums text-ink">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {grouped.map((group) => (
        <section key={group.kind} className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-xl text-ink sm:text-2xl">{group.title}</h2>
            <span className="label tabular-nums">
              {group.entries.length} entries
            </span>
          </div>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            {group.note}
          </p>

          <ul>
            {group.entries.map((entry, index) => {
              const amount = grantAmountLabel(entry);

              return (
                <li key={entry.id} className="border-b border-line">
                  <Link
                    href={grantPath(entry.id)}
                    className="group grid grid-cols-12 gap-x-4 gap-y-2 py-5"
                  >
                    <span className="label col-span-2 pt-1 tabular-nums sm:col-span-1">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="col-span-10 sm:col-span-7">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[0.95rem] leading-snug text-ink transition-colors group-hover:text-heat">
                          {entry.name}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-heat"
                        />
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {entry.description}
                      </p>
                    </div>

                    <div className="col-span-10 col-start-3 sm:col-span-4 sm:col-start-auto sm:text-right">
                      <p
                        className={
                          amount
                            ? "font-mono text-sm tabular-nums text-ink"
                            : "label text-heat"
                        }
                      >
                        {amount ?? grantPendingShortLabel(entry)}
                      </p>
                      <p className="label mt-1">
                        {entry.unit ?? "Unit not recorded"}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {medianCosts.length > 0 ? (
        <section id="median-costs" className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-xl text-ink sm:text-2xl">
              SEAI median installed costs
            </h2>
            <span className="label tabular-nums">
              {medianCosts.length} measures with medians
            </span>
          </div>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            SEAI publishes a median installed cost for these measures. A median
            is a typical figure, not a quote. Where SEAI has not published one,
            the measure is left out rather than given a made-up range. Ranges
            that have not been verified are not added to totals. Internal and
            external wall insulation has two published medians, one per route,
            so its grant page shows the range between them instead of one row.
          </p>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <caption className="sr-only">
                SEAI median installed cost by measure and house type
              </caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="label py-3 pr-4">
                    Measure
                  </th>
                  {MEDIAN_COLUMNS.map((column) => (
                    <th
                      key={column.label}
                      scope="col"
                      className="label py-3 pr-4 text-right"
                    >
                      {column.label}
                    </th>
                  ))}
                  <th scope="col" className="label py-3 text-right">
                    Checked
                  </th>
                </tr>
              </thead>
              <tbody>
                {medianCosts.map(({ entry, rows }) => (
                  <tr key={entry.id} className="border-b border-line align-top">
                    <th
                      scope="row"
                      className="py-3 pr-4 text-sm font-normal text-ink"
                    >
                      {entry.name}
                      <span className="mt-1 block text-xs text-muted">
                        {entry.unit ?? "per home"}
                      </span>
                    </th>
                    {MEDIAN_COLUMNS.map((column) => {
                      const value = medianFor(rows, column.types);

                      return (
                        <td
                          key={column.label}
                          className="py-3 pr-4 text-right font-mono text-sm tabular-nums text-ink"
                        >
                          {value === null ? "Not published" : formatEur(value)}
                        </td>
                      );
                    })}
                    <td className="py-3 text-right text-xs text-muted">
                      {formatIsoDate(entry.lastVerified)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted">
            Source: SEAI median cost publications, January to June 2026. A
            median is not a quote. The One Stop Shop row is a whole-project
            median, not a single measure.
          </p>
        </section>
      ) : null}

      <div className="mt-10 border border-line px-5 py-4">
        <p className="label">How these pages are maintained</p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Every page is generated from the versioned config file. An amount is
          published only when it has a source, a quoted sentence and a check
          date. Read the{" "}
          <Link
            href="/disclaimer"
            className="text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
          >
            disclaimer
          </Link>{" "}
          or see every entry in{" "}
          <Link
            href="/#catalogue"
            className="text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
          >
            the catalogue
          </Link>
          .
        </p>
      </div>

      <section className="mt-14 border border-line px-5 py-8 sm:px-8">
        <p className="label">Not sure which apply?</p>
        <h2 className="mt-3 max-w-[24ch] text-[1.7rem] leading-[1.02] text-ink sm:text-[2.2rem]">
          Your answers narrow this list to your house.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
          The check applies these rules to your walls, attic, heating and plans,
          then orders the work. It does not apply for anything.
        </p>
        <ButtonLink href="/check" className="mt-6">
          Start the check
          <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </section>
    </div>
  );
}
