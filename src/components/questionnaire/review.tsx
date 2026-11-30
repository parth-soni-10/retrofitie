"use client";

import {
  formatAnswer,
  isUnsure,
  questions,
  steps,
} from "@/lib/questionnaire/questions";
import { NOT_SURE, type DraftAnswers } from "@/lib/questionnaire/schema";

/**
 * The last screen before finishing. Every answer is editable in place, and the
 * "not sure" answers are listed together because they are the ones the report
 * has to qualify.
 */
export function Review({
  answers,
  onEdit,
}: {
  answers: DraftAnswers;
  onEdit: (step: number) => void;
}) {
  const unsure = questions.filter((question) => isUnsure(answers[question.id]));

  return (
    <div>
      <h2 className="max-w-[22ch] text-[1.7rem] leading-[1.02] text-ink sm:text-[2.2rem]">
        {questions.length} answers. Change any of them.
      </h2>
      <p className="mt-4 max-w-lg text-[0.95rem] leading-relaxed text-muted">
        This is what the plan will be built from. Nothing is sent anywhere until
        you ask for quotes.
      </p>

      <ol className="mt-10 border-t border-line">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className="grid gap-4 border-b border-line py-6 sm:grid-cols-12 sm:gap-6"
          >
            <div className="sm:col-span-3">
              <p className="label">
                {String(index + 1).padStart(2, "0")} / {step.title}
              </p>
              <button
                type="button"
                onClick={() => onEdit(index)}
                className="label mt-3 text-heat underline underline-offset-4 hover:text-ink"
              >
                Edit
              </button>
            </div>

            <dl className="grid gap-3 sm:col-span-9">
              {step.questions.map((question) => (
                <div
                  key={question.id}
                  className="grid gap-1 sm:grid-cols-12 sm:gap-4"
                >
                  <dt className="text-sm leading-relaxed text-muted sm:col-span-5">
                    {question.prompt}
                  </dt>
                  <dd className="text-sm leading-relaxed text-ink sm:col-span-7">
                    {formatAnswer(question, answers[question.id])}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>

      <div className="mt-8 border border-line px-5 py-5">
        <p className="label text-ink">Where you said not sure</p>

        {unsure.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Nothing. Every answer is a definite one.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {unsure.map((question) => (
              <li key={question.id} className="grid gap-1 text-sm leading-relaxed">
                <span className="text-ink">{question.prompt}</span>
                <span className="text-muted">
                  {
                    question.options.find((option) => option.value === NOT_SURE)
                      ?.note
                  }
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
