"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { config } from "@/lib/config";
import {
  buildResult,
  type EngineData,
  type EngineResult,
  type GrantResult,
  type MoneyRange,
  type Verdict,
} from "@/lib/engine";
import { formatEur, formatIsoDate } from "@/lib/format";
import { questionNumber, questions } from "@/lib/questionnaire/questions";
import { clearDraft, loadDraft } from "@/lib/questionnaire/storage";
import { cn } from "@/lib/utils";

const DATA: EngineData = {
  grants: config.grants,
  eligibility: config.eligibility,
  costs: config.costs,
  plan: config.plan,
};

const VERDICTS: Record<Verdict, { label: string; tone: string }> = {
  eligible: { label: "Meets the rules", tone: "text-cold" },
  likely: { label: "Likely to qualify", tone: "text-heat" },
  unclear: { label: "Unclear", tone: "text-muted" },
  not_eligible: { label: "Not eligible", tone: "text-muted" },
};

function costText(cost: MoneyRange): string | null {
  if (cost.low === null || cost.high === null) return null;
  return `${formatEur(cost.low)} to ${formatEur(cost.high)}`;
}

/** Why a support is not a plain yes, in the household's own terms. */
function reasonFor(grant: GrantResult): string | null {
  if (grant.verdict === "eligible") return null;
  if (grant.verdict === "not_eligible") return "One or more rules not met";

  const reasons = new Set(
    grant.rules
      .filter((rule) => rule.outcome === "unknown")
      .map((rule) => rule.reason),
  );

  if (reasons.has("unverified")) return "SEAI figures not verified yet";
  if (reasons.has("unsupported")) return "Not checkable by this version";
  return "You answered not sure";
}

/**
 * The saved draft is read a tick after mount so the first paint is the static
 * shell and the report can never disagree with it.
 */
export function ResultView() {
  const router = useRouter();
  const [result, setResult] = useState<EngineResult | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const draft = loadDraft();
      if (!draft || Object.keys(draft.answers).length === 0) {
        setMissing(true);
        return;
      }

      setResult(buildResult(draft.answers, DATA));
    }, 0);

    return () => window.clearTimeout(id);
  }, []);

  function restart() {
    clearDraft();
    router.push("/check");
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

  const { grants, plan, unsureFields, summary } = result;
  const entries = new Map(config.grants.map((entry) => [entry.id, entry]));

  const stats: [string, string | number][] = [
    ["Supports tracked", summary.tracked],
    ["Meet the rules", summary.eligible],
    ["Unclear", summary.unclear],
    ["Amounts confirmed", `${summary.amountsConfirmed} / ${summary.tracked}`],
  ];

  return (
    <div>
      <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-ground px-4 py-4">
            <dt className="label">{label}</dt>
            <dd className="mt-2 font-mono text-xl tabular-nums text-ink">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-xl text-ink sm:text-2xl">The order to do it in</h2>
          <span className="label tabular-nums">{plan.length} steps</span>
        </div>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
          Fabric first, heat pump last. A cost appears only when both ends of
          the range have been checked, so nothing here is an estimate dressed up
          as a price.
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
              const cost = costText(step.cost);
              const pending =
                step.kind === "scheme" || step.kind === "finance"
                  ? "No fixed cost"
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

                  <div className="col-span-12 sm:col-span-4 sm:text-right">
                    {cost ? (
                      <>
                        <p className="font-mono text-sm tabular-nums text-ink">
                          {cost}
                        </p>
                        {step.costChecked ? (
                          <p className="label mt-1">
                            Checked {formatIsoDate(step.costChecked)}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <p className="label text-heat">{pending}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-xl text-ink sm:text-2xl">Every support, checked</h2>
          <span className="label tabular-nums">{grants.length} entries</span>
        </div>

        <ul className="mt-2 border-t border-line">
          {grants.map((grant, index) => {
            const entry = entries.get(grant.grantId);
            const verdict = VERDICTS[grant.verdict];
            const reason = reasonFor(grant);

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
                  {reason ? <p className="label mt-1">{reason}</p> : null}
                </div>
                <span
                  className={cn(
                    "label col-span-12 sm:col-span-4 sm:text-right",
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
              const question = questions.find((item) => item.id === id);
              if (!question) return null;

              return (
                <li key={id} className="flex items-baseline gap-3">
                  <span className="label tabular-nums">
                    {String(questionNumber(id)).padStart(2, "0")}
                  </span>
                  <span className="text-sm text-ink">{question.prompt}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="mt-12 flex flex-wrap items-center gap-3">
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
