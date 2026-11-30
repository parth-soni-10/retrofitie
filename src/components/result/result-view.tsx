"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Link2, Printer, RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { QuoteRequest } from "@/components/result/quote-request";
import { config, type GrantEntry } from "@/lib/config";
import {
  buildResult,
  type EngineResult,
  type GrantResult,
  type PlanTotals,
  type Verdict,
} from "@/lib/engine";
import { formatEur, formatIsoDate } from "@/lib/format";
import { grantSourceLabel } from "@/lib/grants";
import { questions } from "@/lib/questionnaire/questions";
import type { DraftAnswers } from "@/lib/questionnaire/schema";
import { clearDraft, loadDraft } from "@/lib/questionnaire/storage";
import { readShareHash, shareHash } from "@/lib/share";
import { cn } from "@/lib/utils";

const GRANTS_BY_ID = new Map(config.grants.map((entry) => [entry.id, entry]));
const RULE_SETS_BY_ID = new Map(
  config.eligibility.map((entry) => [entry.ruleSetId, entry]),
);

const VERDICTS: Record<Verdict, { label: string; tone: string }> = {
  eligible: { label: "Meets the rules", tone: "text-cold" },
  likely: { label: "Likely to qualify", tone: "text-heat" },
  unclear: { label: "Unclear", tone: "text-muted" },
  not_eligible: { label: "Not eligible", tone: "text-muted" },
};

type RuleDetail = { explanation: string; why: string };

function ApplicationNote({
  note,
}: {
  note: NonNullable<GrantEntry["applicationNote"]>;
}) {
  return (
    <div className="mt-4 border-l border-heat/50 pl-4">
      <p className="label text-heat">Before you apply</p>
      <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted">
        {note.text}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        <a
          href={note.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-cold underline decoration-line underline-offset-4 transition-colors hover:decoration-cold"
        >
          {grantSourceLabel(note.sourceUrl)}
          <span aria-hidden="true"> ↗</span>
        </a>{" "}
        · checked {formatIsoDate(note.lastVerified)}
      </p>
      <details className="mt-2">
        <summary className="label cursor-pointer">
          Timing source wording
        </summary>
        <blockquote className="mt-1 border-l border-line pl-3 text-xs leading-relaxed text-muted">
          {note.sourceQuote}
        </blockquote>
      </details>
    </div>
  );
}

/**
 * The rules behind a verdict, in language a household can act on. The
 * verifier's note is deliberately not used here; it belongs in /verify.
 */
function ruleDetails(grant: GrantResult): RuleDetail[] {
  const entry = GRANTS_BY_ID.get(grant.grantId);
  const ruleSet = entry
    ? RULE_SETS_BY_ID.get(entry.eligibility.ruleSetId)
    : undefined;
  if (!ruleSet) return [];

  return grant.rules.flatMap((result, index) => {
    const rule = ruleSet.rules[index];
    if (!rule || result.outcome === "pass") return [];

    const why =
      result.outcome === "fail"
        ? "Not met"
        : result.reason === "unverified"
          ? "Not verified yet"
          : result.reason === "unsure"
            ? "Not answered or not sure"
            : result.reason === "after_works"
              ? "May pass after insulation"
              : "Not checkable here";

    return [{ explanation: rule.explanation, why }];
  });
}

/** Step names, shortened to a phrase that still names what is missing. */
function missingFigures(names: string[]): ReactNode {
  const shown = names.slice(0, 3);
  const rest = names.length - shown.length;
  if (names.length === 1) return names[0];

  return (
    <>
      {names.length} steps:{" "}
      {shown.map((name, index) => (
        <span key={name}>
          <span className="whitespace-nowrap">{name}</span>
          {index < shown.length - 1 ? ", " : ""}
        </span>
      ))}
      {rest > 0 ? ` and ${rest} more` : ""}
    </>
  );
}

/** The plan's sums, or an explicit statement of what they are waiting on. */
function BottomLine({ totals }: { totals: PlanTotals }) {
  const { cost, net } = totals;

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-xl text-ink sm:text-2xl">The bottom line</h2>
        <span className="label">Checked figures only</span>
      </div>

      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        Sums of the checked figures in the plan. Only grants marked Meets the
        rules are deducted; grants still marked Unclear are left out. A
        published SEAI median is a typical figure, not a quote. A missing checked
        cost, or a grant amount that is not fixed, keeps the total incomplete.
        Unverified ranges are never summed.
      </p>

      <dl className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-2">
        <div className="bg-ground px-4 py-5 sm:px-5">
          <dt className="label">Installed cost before grants</dt>
          <dd className="mt-3">
            {cost.status === "complete" ? (
              <>
                <p className="font-mono text-lg tabular-nums text-ink">
                  {cost.basis === "median"
                    ? `SEAI median ${formatEur(cost.low)}`
                    : `${formatEur(cost.low)} to ${formatEur(cost.high)}`}
                </p>
                {cost.basis === "median" ? (
                  <p className="label mt-2">
                    SEAI median total, not a quote
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <p className="label text-heat">Incomplete</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Waiting on a checked cost for {missingFigures(cost.missing)}.
                </p>
              </>
            )}
          </dd>
        </div>

        <div className="bg-ground px-4 py-5 sm:px-5">
          <dt className="label">After grants that meet the rules</dt>
          <dd className="mt-3">
            {net.status === "complete" ? (
              <>
                <p className="font-mono text-lg tabular-nums text-ink">
                  {net.basis === "median"
                    ? `SEAI median ${formatEur(net.low)}`
                    : `${formatEur(net.low)} to ${formatEur(net.high)}`}
                </p>
                <p className="label mt-2">
                  {formatEur(net.grants)} in grants deducted
                </p>
                {net.basis === "median" ? (
                  <p className="label mt-1">
                    After grants, at published SEAI medians
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <p className="label text-heat">Incomplete</p>
                {cost.status === "incomplete" ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Waiting on the installed cost.
                  </p>
                ) : null}
                {net.missingGrants.length > 0 ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    The net stays incomplete while there is no fixed grant
                    amount for {missingFigures(net.missingGrants)}. A cap or
                    checked range is not deducted until SEAI sets the final
                    amount.
                  </p>
                ) : null}
                {net.missingStacking.length > 0 ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Waiting on a verified combined limit for{" "}
                    {net.missingStacking.length === 1
                      ? net.missingStacking[0]
                      : `${net.missingStacking.length} groups: ${net.missingStacking.join(", ")}`}
                    .
                  </p>
                ) : null}
              </>
            )}
          </dd>
        </div>
      </dl>

      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        Assumes every step is done and every deducted grant is approved. Grants
        that do not meet the rules are left out. Top-up grants come off the work
        they belong to.
      </p>
    </section>
  );
}

const CHECKLIST = [
  {
    step: "Get written approval before you book any work.",
    evidence: "Approval letter",
  },
  {
    step: "Have the BER assessment done before work starts.",
    evidence: "BER certificate",
  },
  {
    step: "Keep the quotes and the final invoices.",
    evidence: "Quotes and invoices",
  },
  {
    step: "Have the second BER assessment done after the work.",
    evidence: "Final BER certificate",
  },
  {
    step: "Submit the grant claim once the work and final BER are complete.",
    evidence: "Claim reference",
  },
  {
    step: "Keep the approval and payment letters.",
    evidence: "Payment letter",
  },
] as const;

/** The paper half of the plan: dates and evidence, with no invented deadline. */
function Checklist() {
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-xl text-ink sm:text-2xl">After the plan</h2>
        <span className="label">Keep the evidence</span>
      </div>

      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        Most claims fail on sequencing rather than eligibility. Work down this
        list, write the date beside each step, and keep the paperwork.
      </p>

      <ul className="mt-6 border-t border-line sm:hidden">
        {CHECKLIST.map((item) => (
          <li key={item.step} className="border-b border-line py-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                aria-label={`Done: ${item.step}`}
                className="mt-1 size-4 shrink-0 accent-heat"
              />
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-ink">{item.step}</p>
                <dl className="mt-3 grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2">
                  <dt className="label">Evidence</dt>
                  <dd className="text-sm leading-relaxed text-muted">
                    {item.evidence}
                  </dd>
                  <dt className="label">Date</dt>
                  <dd>
                    <span className="block h-5 w-40 max-w-full border-b border-line" />
                  </dd>
                </dl>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <table className="mt-6 hidden w-full border-collapse text-left sm:table">
        <caption className="sr-only">
          Application checklist with dates and evidence
        </caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="label py-3 pr-4">
              Done
            </th>
            <th scope="col" className="label py-3 pr-4">
              Step
            </th>
            <th scope="col" className="label py-3 pr-4">
              Evidence to keep
            </th>
            <th scope="col" className="label py-3">
              Date
            </th>
          </tr>
        </thead>
        <tbody>
          {CHECKLIST.map((item) => (
            <tr key={item.step} className="border-b border-line align-top">
              <td className="py-4 pr-4">
                <input
                  type="checkbox"
                  aria-label={`Done: ${item.step}`}
                  className="size-4 accent-heat"
                />
              </td>
              <td className="py-4 pr-4 text-sm leading-relaxed text-ink">
                {item.step}
              </td>
              <td className="py-4 pr-4 text-sm leading-relaxed text-muted">
                {item.evidence}
              </td>
              <td className="py-4">
                <span className="block h-5 w-24 border-b border-line" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/**
 * The saved draft is read a tick after mount so the first paint is the static
 * shell and the report can never disagree with it.
 */
export function ResultView({ quoteEnabled }: { quoteEnabled: boolean }) {
  const router = useRouter();
  const [result, setResult] = useState<EngineResult | null>(null);
  const [missing, setMissing] = useState(false);
  const [answers, setAnswers] = useState<DraftAnswers | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">(
    "idle",
  );
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const shared = readShareHash(window.location.hash);
      const draft = shared ? null : loadDraft();
      const chosen = shared ?? draft?.answers;

      if (!chosen || Object.keys(chosen).length === 0) {
        setMissing(true);
        return;
      }

      setAnswers(chosen);
      setResult(buildResult(chosen, config));
    }, 0);

    return () => window.clearTimeout(id);
  }, []);

  function restart() {
    clearDraft();
    router.push("/check");
  }

  async function copyShareLink() {
    if (!answers) return;

    const url = `${window.location.origin}/check/result#${shareHash(answers)}`;
    setShareUrl(url);

    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  }

  if (missing) {
    return (
      <section className="border border-line px-5 py-10 sm:px-8 sm:py-12">
        <p className="label">Nothing to score yet</p>
        <h2 className="mt-4 max-w-[24ch] text-[1.6rem] leading-[1.05] text-ink sm:text-[2rem]">
          This browser has no saved answers.
        </h2>
        <p className="mt-4 max-w-lg text-[0.95rem] leading-relaxed text-muted">
          The questionnaire takes about two minutes and keeps every answer on
          this device.
        </p>
        <div className="mt-8">
          <ButtonLink href="/check">Start the check</ButtonLink>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <p className="label" aria-live="polite">
        Reading the answers
      </p>
    );
  }

  const { grants, plan, totals, unsureFields, summary } = result;
  const stats: [string, string | number][] = [
    ["Supports tracked", grants.length],
    ["Meet the rules", summary.eligible],
    ["Unclear", summary.unclear],
    ["Single amounts", `${summary.amountsConfirmed} / ${grants.length}`],
  ];

  return (
    <div>
      <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        {stats.map(([label, value]) => (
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

      <div className="mt-6 flex flex-wrap items-center gap-3 print-hide">
        <Button variant="secondary" onClick={copyShareLink}>
          <Link2 aria-hidden="true" />
          Copy share link
        </Button>
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          Print the plan
        </Button>
        <span className="label" aria-live="polite">
          {copyState === "copied" ? "Link copied" : ""}
        </span>
      </div>

      {copyState === "manual" && shareUrl ? (
        <input
          readOnly
          value={shareUrl}
          aria-label="Share link"
          className="mt-3 w-full max-w-xl border border-line bg-raised px-3 py-2 font-mono text-xs text-ink print-hide"
        />
      ) : null}

      <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted print-hide">
        The link carries your answers after the #, which the browser never sends
        to a server. Anyone you send it to can read them.
      </p>

      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-xl text-ink sm:text-2xl">The order to do it in</h2>
          <span className="label tabular-nums">{plan.length} steps</span>
        </div>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
          Fabric first, heat pump last. A cost appears only when every figure
          behind it has been checked. Where SEAI publishes a median, the step
          says SEAI median; that is a typical figure, not a quote. A step with
          no checked figure keeps the total incomplete, and an unverified range
          is never summed.
        </p>

        {plan.length === 0 ? (
          <p className="mt-8 border-t border-line pt-6 text-sm leading-relaxed text-muted">
            No step matches the works you selected. Change an answer to see a
            plan.
          </p>
        ) : (
          <ol className="mt-8 border-t border-line">
            {plan.map((step, index) => {
              const verdict = VERDICTS[step.verdict];
              const pending =
                step.cost.status === "none"
                  ? !step.standalone
                    ? "Top-up, no separate cost"
                    : step.kind === "scheme" || step.kind === "finance"
                      ? "No fixed cost"
                      : "No published SEAI median"
                  : "Cost being verified";

              return (
                <li
                  key={step.grantId}
                  className="grid grid-cols-12 gap-x-4 gap-y-3 border-b border-line py-5"
                >
                  <span className="label col-span-2 tabular-nums sm:col-span-1">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="col-span-10 sm:col-span-7">
                    <p className="text-[0.95rem] leading-snug text-ink">
                      {step.name}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {step.description}
                    </p>
                    <p className={cn("label mt-3", verdict.tone)}>
                      {verdict.label}
                    </p>
                  </div>

                  <div className="col-span-10 col-start-3 sm:col-span-4 sm:col-start-auto sm:text-right">
                    {step.cost.status === "checked" ? (
                      <>
                        <p className="font-mono text-sm tabular-nums text-ink">
                          {step.cost.median
                            ? `SEAI median ${formatEur(step.cost.low)}`
                            : `${formatEur(step.cost.low)} to ${formatEur(step.cost.high)}`}
                        </p>
                        <p className="label mt-1">
                          {step.cost.median
                            ? "Published SEAI median, checked"
                            : "Checked range,"}{" "}
                          {formatIsoDate(step.cost.checked)}
                        </p>
                      </>
                    ) : (
                      <p
                        className={
                          step.cost.status === "none"
                            ? "label"
                            : "label text-heat"
                        }
                      >
                        {pending}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {plan.length > 0 ? <BottomLine totals={totals} /> : null}

      {plan.length > 0 ? <Checklist /> : null}

      {plan.length > 0 && answers ? (
        <QuoteRequest answers={answers} enabled={quoteEnabled} />
      ) : null}

      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-xl text-ink sm:text-2xl">Every support, checked</h2>
          <span className="label tabular-nums">{grants.length} entries</span>
        </div>

        <ul className="mt-2">
          {grants.map((grant, index) => {
            const entry = GRANTS_BY_ID.get(grant.grantId);
            const verdict = VERDICTS[grant.verdict];
            const details = ruleDetails(grant);
            const ruleSet = entry
              ? RULE_SETS_BY_ID.get(entry.eligibility.ruleSetId)
              : undefined;

            return (
              <li
                key={grant.grantId}
                className="grid grid-cols-12 items-baseline gap-x-4 gap-y-1 border-b border-line py-4"
              >
                <span className="label col-span-2 tabular-nums sm:col-span-1">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="col-span-10 sm:col-span-7">
                  <p className="text-sm leading-snug text-ink">
                    {entry?.name ?? grant.grantId}
                  </p>
                  {details.length > 0 ? (
                    <ul className="mt-2 grid gap-1">
                      {details.map((detail, position) => (
                        <li
                          key={`${detail.explanation}-${position}`}
                          className="text-xs leading-relaxed text-muted"
                        >
                          {detail.explanation}{" "}
                          <span className="label whitespace-nowrap text-heat">
                            {detail.why}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {ruleSet?.sourceQuote ? (
                    <details className="mt-2">
                      <summary className="label cursor-pointer">
                        Source wording
                      </summary>
                      <blockquote className="mt-1 border-l border-line pl-3 text-xs leading-relaxed text-muted">
                        {ruleSet.sourceQuote}
                      </blockquote>
                    </details>
                  ) : null}

                  {entry?.applicationNote && grant.verdict !== "not_eligible" ? (
                    <ApplicationNote note={entry.applicationNote} />
                  ) : null}
                </div>
                <span
                  className={cn(
                    "label col-span-10 col-start-3 sm:col-span-4 sm:col-start-auto sm:text-right",
                    verdict.tone,
                  )}
                >
                  {verdict.label}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mt-8 max-w-xl text-sm leading-relaxed text-muted">
        Meets the rules means every rule this version can check passed. It is
        not approval: SEAI decides, and for most grants approval has to be in
        place before any work starts.
      </p>

      {unsureFields.length > 0 ? (
        <section className="mt-10 border border-line px-5 py-6 sm:px-6">
          <p className="label">What we had to assume</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            You answered not sure on{" "}
            {unsureFields.length === 1
              ? "one question"
              : `${unsureFields.length} questions`}
            . A support that depends on one of them is reported as unclear
            rather than likely.
          </p>
          <ul className="mt-5 grid gap-2">
            {unsureFields.map((id) => {
              const position = questions.findIndex((item) => item.id === id);
              const question = questions[position];
              if (!question) return null;

              return (
                <li key={id} className="flex items-baseline gap-3">
                  <span className="label tabular-nums">
                    {String(position + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm text-ink">{question.prompt}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="mt-12 flex flex-wrap items-center gap-3 print-hide">
        <ButtonLink href="/check" variant="secondary">
          <ArrowLeft aria-hidden="true" />
          Change an answer
        </ButtonLink>
        <Button variant="secondary" onClick={restart}>
          <RotateCcw aria-hidden="true" />
          Start again
        </Button>
      </div>
    </div>
  );
}
