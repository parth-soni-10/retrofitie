"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type FieldError,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { CheckboxOptions, RadioOptions, WhyWeAsk } from "./field";
import { Review } from "./review";
import {
  questionNumber,
  questions,
  steps,
  type Question,
} from "@/lib/questionnaire/questions";
import {
  answersSchema,
  type Answers,
  type DraftAnswers,
  type QuestionId,
} from "@/lib/questionnaire/schema";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  type SavedDraft,
} from "@/lib/questionnaire/storage";
import { cn } from "@/lib/utils";

const EMPTY: Partial<Answers> = {};

function errorFor(errors: FieldErrors<Answers>, id: QuestionId) {
  return (errors[id] as FieldError | undefined)?.message;
}

/**
 * Only answers that were actually given. RHF reports untouched fields as
 * undefined or null, and an empty array is a deselection, not an answer; none
 * of those belong in a saved draft.
 */
function givenAnswers(values: Partial<Answers>): DraftAnswers {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => {
      if (value === undefined || value === null) return false;
      return !Array.isArray(value) || value.length > 0;
    }),
  ) as DraftAnswers;
}

/**
 * Old drafts can be missing a question added after they were saved. Resume at
 * the earlier step that holds it, but never move forward past the saved step.
 */
function resumeStep(saved: SavedDraft): number {
  const latest = Math.min(saved.step, steps.length);
  const parsed = answersSchema.safeParse(saved.answers);
  if (parsed.success) return latest;

  const invalid = new Set(
    parsed.error.issues.map((issue) => String(issue.path[0])),
  );
  const first = steps.findIndex((step) =>
    step.questions.some((question) => invalid.has(question.id)),
  );

  return first >= 0 ? Math.min(first, latest) : latest;
}

function formatSavedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "earlier";
  return date.toLocaleDateString("en-IE", { day: "numeric", month: "long" });
}

function QuestionField({
  question,
  register,
  control,
  error,
}: {
  question: Question;
  register: UseFormRegister<Answers>;
  control: Control<Answers>;
  error?: string;
}) {
  const hintId = `hint-${question.id}`;
  const errorId = `error-${question.id}`;
  const describedBy =
    [question.hint ? hintId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <fieldset className="mt-10 max-w-2xl border-t border-line pt-8">
      <legend className="w-full">
        <span className="label">
          Question {String(questionNumber(question.id)).padStart(2, "0")}
        </span>
        <span className="mt-3 block max-w-[30ch] font-display text-[1.4rem] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[1.7rem]">
          {question.prompt}
        </span>
      </legend>

      {question.hint ? (
        <p
          id={hintId}
          className="mt-3 max-w-xl text-sm leading-relaxed text-muted"
        >
          {question.hint}
        </p>
      ) : null}

      <div className="mt-5">
        {question.multiple ? (
          <Controller
            control={control}
            name={question.id}
            render={({ field }) => (
              <CheckboxOptions
                options={question.options}
                value={Array.isArray(field.value) ? field.value : []}
                onChange={field.onChange}
                describedBy={describedBy}
              />
            )}
          />
        ) : (
          <RadioOptions
            options={question.options}
            registration={register(question.id)}
            describedBy={describedBy}
          />
        )}
      </div>

      <WhyWeAsk>{question.why}</WhyWeAsk>

      {error ? (
        <p id={errorId} role="alert" className="mt-3 text-sm text-heat">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function Wizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [resumedAt, setResumedAt] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    reset,
    formState: { errors },
  } = useForm<Answers>({
    resolver: zodResolver(answersSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });

  // useWatch rather than a watch() subscription: it is React Compiler safe and
  // there are no text inputs here, so one render per selection is free.
  const watched = useWatch({ control });

  // Resume is read a tick after mount, never during render, so the first paint
  // is the static HTML and the two can never disagree.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const saved = loadDraft();
      if (!saved) return;

      reset(saved.answers);
      setStep(resumeStep(saved));
      setResumedAt(saved.savedAt);
    }, 0);

    return () => window.clearTimeout(id);
  }, [reset]);

  // Save on change, debounced, so a reload never loses more than a few letters.
  // The step is captured from this render, not a ref, so the draft can never
  // pair today's answers with yesterday's screen.
  useEffect(() => {
    const answers = givenAnswers(watched ?? {});
    if (Object.keys(answers).length === 0) return;

    const timer = window.setTimeout(() => {
      saveDraft({
        version: 1,
        answers,
        step,
        savedAt: new Date().toISOString(),
      });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [watched, step]);

  // Move focus with the screen, the way a page navigation would.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const isReview = step === steps.length;
  const current = steps[Math.min(step, steps.length - 1)];
  const progress = ((step + 1) / (steps.length + 1)) * 100;

  function restart() {
    clearDraft();
    reset(EMPTY);
    setStep(0);
    setResumedAt(null);
  }

  function goBack() {
    setStep((value) => Math.max(0, value - 1));
  }

  async function goNext() {
    const fields = steps[step].questions.map((question) => question.id);
    const valid = await trigger(fields, { shouldFocus: true });
    if (valid) {
      setStep((value) => Math.min(steps.length, value + 1));
    }
  }

  // Written synchronously, before navigating: the result page reads the draft
  // on mount, and the debounced save above may not have fired for a last-minute
  // change on the review screen.
  function onValid(values: Answers) {
    saveDraft({
      version: 1,
      answers: givenAnswers(values),
      step: steps.length,
      savedAt: new Date().toISOString(),
    });
    router.push("/check/result");
  }

  function onInvalid(formErrors: FieldErrors<Answers>) {
    const first = questions.find((question) => formErrors[question.id]);
    if (!first) return;

    const index = steps.findIndex((candidate) =>
      candidate.questions.some((question) => question.id === first.id),
    );
    if (index >= 0) setStep(index);
  }

  return (
    <div>
      <div className="border-b border-line pb-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="label">Questionnaire</span>
          <span className="label tabular-nums">
            {isReview ? "Review" : `Screen ${step + 1} of ${steps.length}`}
          </span>
        </div>
        <div className="mt-4 h-px w-full bg-line">
          <div
            className="h-px bg-heat transition-[width] duration-500 ease-seal"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {resumedAt ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-line px-4 py-3">
          <p className="text-sm text-muted">
            Picked up your saved answers from {formatSavedAt(resumedAt)}.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setResumedAt(null)}
              className="label hover:text-ink"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={restart}
              className="label text-heat hover:text-ink"
            >
              Start again
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <ol className="border-t border-line">
            {steps.map((candidate, index) => {
              const active = index === step;
              const complete = index < step;

              return (
                <li
                  key={candidate.id}
                  className="flex items-baseline gap-3 border-b border-line py-3"
                >
                  <span
                    className={cn(
                      "label tabular-nums",
                      complete && "text-cold",
                      active && "text-heat",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "text-sm",
                      active ? "text-ink" : "text-muted",
                    )}
                  >
                    {candidate.title}
                  </span>
                  {complete ? (
                    <Check
                      aria-hidden="true"
                      className="ml-auto size-3 text-cold"
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </aside>

        <form
          noValidate
          onSubmit={handleSubmit(onValid, onInvalid)}
          className="lg:col-span-9"
        >
          {isReview ? (
            <Review answers={watched} onEdit={setStep} />
          ) : (
            <>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="max-w-[22ch] text-[1.7rem] leading-[1.02] text-ink outline-none sm:text-[2.2rem]"
              >
                {current.title}
              </h2>

              {current.questions.map((question) => (
                <QuestionField
                  key={question.id}
                  question={question}
                  register={register}
                  control={control}
                  error={errorFor(errors, question.id)}
                />
              ))}
            </>
          )}

          <div className="mt-10 flex max-w-2xl items-center justify-between gap-4 border-t border-line pt-6">
            <Button
              variant="secondary"
              onClick={goBack}
              className={step === 0 ? "invisible" : undefined}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>

            {isReview ? (
              <Button type="submit">
                Finish
                <Check aria-hidden="true" />
              </Button>
            ) : (
              <Button onClick={goNext}>
                Continue
                <ArrowRight aria-hidden="true" />
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
