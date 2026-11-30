import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { HeatSection } from "@/components/heat-section";
import { StructuredData, faqJsonLd } from "@/components/structured-data";
import { ButtonLink } from "@/components/ui/button";
import { VerifiedFigure } from "@/components/verified-figure";
import { config } from "@/lib/config";
import { formatIsoDate } from "@/lib/format";
import {
  GRANT_KIND_LABELS,
  grantAmountLabel,
  grantPath,
  grantPendingShortLabel,
  hasVerifiedAmount,
} from "@/lib/grants";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const frame = "mx-auto w-full max-w-[1240px] px-5 sm:px-8";

const sectionClass =
  "grid scroll-mt-8 gap-8 border-b border-line py-14 sm:py-20 lg:grid-cols-12 lg:gap-12";

const outputs = [
  {
    title: "Which supports may apply",
    body: "Matched against the age of the house, its walls, attic, heating and any grants already claimed. We report likely, unclear or not eligible. Never approved.",
  },
  {
    title: "Typical cost after the grant",
    body: "A published median or a checked range for the work, and what is left to pay once the grant comes off. A grant amount on its own tells you nothing useful.",
  },
  {
    title: "The order to do it in",
    body: "Fabric first, heat pump last, with a reason attached to every step. The sequence is the part most people get wrong.",
  },
  {
    title: "The evidence behind it",
    body: "Every checked figure carries its source and the date we read it. We do not invent a BER band or a bill saving for an individual measure.",
  },
] as const;

const faqs: FaqItem[] = [
  {
    question: "Is this free?",
    answer:
      "Yes. There is no account and no charge, and you can read the whole plan without giving us your name.",
  },
  {
    question: "Will you apply for the grant for me?",
    answer:
      "No. We are not SEAI and we cannot apply on your behalf. We show you which schemes exist, what they may cover, and the order to do the work in. The application is yours, and for most grants approval has to be in place before any work starts.",
  },
  {
    question: "Why do you ask about social welfare payments?",
    answer:
      "One scheme, free upgrades for households on certain payments, depends on it, and it changes which route we point you towards. The answer stays inside your anonymous answers, is never attached to your name, and the privacy policy explains exactly how that works.",
  },
  {
    question: "How accurate are the figures?",
    answer:
      "They are ranges, not quotes. Real prices depend on the house, the contractor and what the work turns up. Treat them as the start of a conversation and confirm everything with SEAI and a contractor.",
  },
  {
    question: "Do I need a BER assessment first?",
    answer:
      "For most grants, yes. You need a BER before the work and another after it to prove the improvement. It is a cost rather than a grant, so it appears in your total.",
  },
  {
    question: "What if I do not know my BER or my wall type?",
    answer:
      "Answer not sure. You still get a plan, we use a cautious assumption, and we list every assumption we made so you know what to check.",
  },
  {
    question: "Do you sell my details?",
    answer:
      "No. Your answers stay with us unless you tick the consent box on the quote request, which shares the project details with up to three local contractors. Nothing else is shared or sold.",
  },
];

const homeFaqJsonLd = {
  "@context": "https://schema.org",
  ...faqJsonLd(faqs),
};

function SectionRail({ index, title }: { index: string; title: string }) {
  return (
    <div className="lg:col-span-2">
      <p className="label">{index}</p>
      <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-muted">
        {title}
      </p>
    </div>
  );
}

export default function HomePage() {
  const { grants, meta } = config;
  const verified = grants.filter((entry) => entry.status === "VERIFIED").length;
  const confirmed = grants.filter(hasVerifiedAmount).length;
  const rulesConfirmed = config.eligibility.filter(
    (entry) => entry.status === "VERIFIED",
  ).length;

  return (
    <div className={frame}>
      <StructuredData data={homeFaqJsonLd} />

      {/* ---------------------------------------------------------------- *
       * Hero
       * ---------------------------------------------------------------- */}
      <section className="grid gap-10 border-b border-line py-14 sm:py-20 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="label">SEAI / IE</span>
            <span aria-hidden="true" className="h-px w-8 bg-line" />
            <span className="label">Survey no. 01</span>
          </div>

          <h1 className="mt-8 max-w-[13ch] text-[2.75rem] leading-[0.94] text-ink sm:text-[3.6rem] lg:text-[4rem]">
            Your house loses heat in three directions.
          </h1>

          <p className="mt-5 max-w-[30ch] font-display text-[1.35rem] leading-[1.14] tracking-[-0.02em] text-muted sm:text-[1.65rem]">
            The order you fix them in decides whether the rest works.
          </p>

          <p className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-muted">
            {SITE.name} turns twelve answers about your home into the supports
            you may qualify for, a typical cost for each job, and a plan ordered by
            building physics rather than by grant size.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/check" size="lg" className="group">
              Start the check
              <ArrowRight
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </ButtonLink>
            <ButtonLink
              href="#method"
              variant="secondary"
              size="lg"
              className="group"
            >
              Read the method
            </ButtonLink>
          </div>

          <p className="mt-5 label">
            Free / No account / A short check
          </p>
        </div>

        {/* Field note: the honest state of the data, as a design element. */}
        <aside className="lg:col-span-5">
          <div className="border border-line bg-raised">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="label text-ink">Field note 01</span>
              <span className="label">Config {meta.configVersion}</span>
            </div>
            <dl className="divide-y divide-line">
              {[
                ["Supports verified", `${verified} / ${grants.length}`],
                ["Single amounts published", `${confirmed} / ${grants.length}`],
                [
                  "Rule sets confirmed",
                  `${rulesConfirmed} / ${config.eligibility.length}`,
                ],
                ["Last checked", formatIsoDate(meta.lastVerified)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 px-5 py-4"
                >
                  <dt className="label">{label}</dt>
                  <dd className="font-mono text-sm tabular-nums text-ink">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-line px-5 py-4">
              <p className="text-xs leading-relaxed text-muted">
                A single amount is published only when the source gives one. A
                cost or a route has no single grant figure, and neither is
                guessed or added to your total.
              </p>
            </div>
          </div>
        </aside>
      </section>

      {/* ---------------------------------------------------------------- *
       * 01 Premise
       * ---------------------------------------------------------------- */}
      <section className={sectionClass}>
        <SectionRail index="01" title="Premise" />
        <div className="lg:col-span-10">
          <h2 className="max-w-[26ch] text-[1.9rem] leading-[1.05] text-ink sm:text-[2.9rem]">
            A grant list tells you what exists. It does not tell you what to do
            first.
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 sm:gap-10">
            <p className="max-w-prose text-[0.95rem] leading-relaxed text-muted">
              Most Irish homes that get retrofitted badly, get retrofitted in the
              wrong order. A heat pump goes into a house that still leaks, and it
              costs more to run than the boiler it replaced. Windows get replaced
              first because they are the visible part, when the attic would have
              returned more.
            </p>
            <p className="max-w-prose text-[0.95rem] leading-relaxed text-muted">
              So the plan you get here is ordered by what makes the next step
              work. Roof and walls hold the heat in, ventilation handles the
              moisture once the house is sealed, the heat pump is sized for the
              house that is left, and solar goes on the roof to run it.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * 02 Method: signature figure
       * ---------------------------------------------------------------- */}
      <section id="method" className={sectionClass}>
        <SectionRail index="02" title="Method" />
        <div className="lg:col-span-10">
          <h2 className="max-w-[24ch] text-[1.9rem] leading-[1.05] text-ink sm:text-[2.9rem]">
            Heat leaves a house through the roof, the walls and the glass.
          </h2>
          <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-muted">
            Scroll the three routes. Each one closes as you read, and the house
            fills with the heat it was losing.
          </p>

          <div className="mt-12">
            <HeatSection />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * 03 Output
       * ---------------------------------------------------------------- */}
      <section className={sectionClass}>
        <SectionRail index="03" title="Output" />
        <div className="lg:col-span-10">
          <h2 className="max-w-[22ch] text-[1.9rem] leading-[1.05] text-ink sm:text-[2.9rem]">
            Four things you leave with.
          </h2>

          <ul className="mt-10 border-t border-line">
            {outputs.map((item) => (
              <li
                key={item.title}
                className="grid gap-2 border-b border-line py-6 sm:grid-cols-12 sm:gap-8"
              >
                <h3 className="text-lg leading-snug text-ink sm:col-span-4">
                  {item.title}
                </h3>
                <p className="text-[0.95rem] leading-relaxed text-muted sm:col-span-8">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * 04 Catalogue
       * ---------------------------------------------------------------- */}
      <section id="catalogue" className={sectionClass}>
        <SectionRail index="04" title="Catalogue" />
        <div className="lg:col-span-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-[22ch] text-[1.9rem] leading-[1.05] text-ink sm:text-[2.9rem]">
              Every support we track, in the order we could verify them.
            </h2>
            <span className="label tabular-nums">
              {grants.length} entries
            </span>
          </div>

          <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-muted">
            Grant amounts are set by SEAI and change without much notice. Each
            figure here carries the date we last checked it. {confirmed} of{" "}
            {grants.length} supports publish a single amount; the rest are a cost
            or a route with no single grant figure.
          </p>

          <ul className="mt-10 border-t border-line">
            {grants.map((entry, index) => {
              const amount = grantAmountLabel(entry);

              return (
                <li
                  key={entry.id}
                  className="grid gap-2 border-b border-line py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <span className="label tabular-nums sm:col-span-1">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="sm:col-span-6">
                    <Link
                      href={grantPath(entry.id)}
                      className="text-[0.95rem] leading-snug text-ink transition-colors hover:text-heat"
                    >
                      {entry.name}
                    </Link>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {entry.description}
                    </p>
                  </div>
                  <span className="label sm:col-span-2">
                    {GRANT_KIND_LABELS[entry.kind]}
                  </span>
                  <span
                    className={
                      amount
                        ? "font-mono text-sm tabular-nums text-ink sm:col-span-3 sm:text-right"
                        : "font-mono text-[0.6875rem] uppercase tracking-[0.14em] tabular-nums text-heat sm:col-span-3 sm:text-right"
                    }
                  >
                    {amount ?? grantPendingShortLabel(entry)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <ButtonLink href="/grants" variant="secondary" size="sm">
              All support pages
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
            <p className="max-w-md text-xs leading-relaxed text-muted">
              Each page carries the rules, the plan position and the source
              behind the entry.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-line px-5 py-4">
            <VerifiedFigure
              amountLabel={null}
              sourceUrl="https://www.seai.ie/grants/home-energy-grants"
              lastVerified={meta.lastVerified}
            />
            <p className="max-w-sm text-xs leading-relaxed text-muted">
              A route or a cost has no single grant amount. Neither is guessed or
              added to a total.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * 05 Sources
       * ---------------------------------------------------------------- */}
      <section className={sectionClass}>
        <SectionRail index="05" title="Sources" />
        <div className="lg:col-span-10">
          <div className="grid gap-10 sm:grid-cols-12 sm:gap-8">
            <div className="sm:col-span-5">
              <h2 className="text-[1.9rem] leading-[1.05] text-ink sm:text-[2.4rem]">
                Where the numbers come from.
              </h2>
              <p className="mt-5 text-[0.95rem] leading-relaxed text-muted">
                Every grant, cost figure and eligibility rule sits in a versioned
                config file with a source and a date. When SEAI changes a scheme,
                the date moves and the app says when it last looked.
              </p>
              <p className="mt-6 label">
                Last verified {formatIsoDate(meta.lastVerified)}
              </p>
            </div>

            <ul className="border-t border-line sm:col-span-7">
              {meta.sources.map((source, index) => (
                <li key={source.url} className="border-b border-line">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-baseline gap-4 py-4"
                  >
                    <span className="label tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 text-sm text-ink transition-colors group-hover:text-heat">
                      {source.label}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-heat"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * 06 Appendix
       * ---------------------------------------------------------------- */}
      <section id="appendix" className={sectionClass}>
        <SectionRail index="06" title="Appendix" />
        <div className="lg:col-span-10">
          <h2 className="max-w-[20ch] text-[1.9rem] leading-[1.05] text-ink sm:text-[2.9rem]">
            Questions that come before the questionnaire.
          </h2>
          <div className="mt-10 max-w-3xl">
            <FaqList items={faqs} />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- *
       * Call to action
       * ---------------------------------------------------------------- */}
      <section className="py-14 sm:py-20">
        <div className="bg-heat px-6 py-12 text-ground sm:px-12 sm:py-16">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-ground">
            A short check / Two minutes
          </p>
          <h2 className="mt-5 max-w-[24ch] text-[2rem] leading-[0.98] text-ground sm:text-[3.2rem]">
            Find out what your house needs before you spend a euro on it.
          </h2>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink
              href="/check"
              size="lg"
              variant="secondary"
              className="group border-ground/40 text-ground before:bg-ink hover:border-ink hover:text-ground"
            >
              Start the check
              <ArrowRight
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </ButtonLink>
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-ground">
              No account. We ask for your name only if you request quotes.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
