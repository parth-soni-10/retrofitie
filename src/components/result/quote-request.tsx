"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { submitQuote } from "@/app/check/result/actions";
import { COUNTY_OPTIONS } from "@/lib/leads/counties";
import {
  INITIAL_QUOTE_STATE,
  QUOTE_CONSENT_TEXT,
  type QuoteFormState,
} from "@/lib/leads/schema";
import type { DraftAnswers } from "@/lib/questionnaire/schema";

const inputClass =
  "mt-2 w-full border border-line bg-raised px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-heat";

function FieldError({
  state,
  name,
}: {
  state: QuoteFormState;
  name: string;
}) {
  const message = state.fieldErrors?.[name]?.[0];
  if (!message) return null;

  return (
    <p
      id={`quote-${name}-error`}
      className="mt-1 text-xs leading-relaxed text-heat"
      role="alert"
    >
      {message}
    </p>
  );
}

export function QuoteRequest({
  answers,
  enabled,
}: {
  answers: DraftAnswers;
  enabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    submitQuote,
    INITIAL_QUOTE_STATE,
  );
  const [fields, setFields] = useState({
    name: "",
    email: "",
    phone: "",
    county: "",
    consent: false,
  });

  function setField<K extends keyof typeof fields>(
    key: K,
    value: (typeof fields)[K],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  return (
    <section id="quotes" className="mt-14 print-hide">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-xl text-ink sm:text-2xl">Request quotes</h2>
        <span className="label">Local contractors</span>
      </div>

      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        If you want to take the plan further, ask for quotes. We will use these
        details to follow up on the request and, with your consent, share them
        with up to three local contractors. Nothing is shared until you tick the
        consent box below.
      </p>

      {!enabled ? (
        <div className="mt-6 border border-line px-5 py-5">
          <p className="label text-heat">Not open yet</p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Quote requests are not open yet. Your plan is still yours to print,
            share or take to a contractor yourself.
          </p>
        </div>
      ) : state.status === "success" ? (
        <div className="mt-6 border border-line px-5 py-5" role="status">
          <p className="label text-cold">Request received</p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {state.message}
          </p>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted">
            Keep your plan. We will only use these details to follow up on this
            request.
          </p>
        </div>
      ) : (
        <form
          action={formAction}
          className="mt-6 grid gap-5 border-t border-line pt-6 sm:grid-cols-2"
        >
          <input
            type="hidden"
            name="answers"
            value={JSON.stringify(answers)}
          />

          <div className="sr-only" aria-hidden="true">
            <label htmlFor="quote-website">Website</label>
            <input
              id="quote-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div>
            <label htmlFor="quote-name" className="label">
              Name
            </label>
            <input
              id="quote-name"
              name="name"
              type="text"
              value={fields.name}
              onChange={(event) => setField("name", event.target.value)}
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              className={inputClass}
              aria-describedby={
                state.fieldErrors?.name ? "quote-name-error" : undefined
              }
            />
            <FieldError state={state} name="name" />
          </div>

          <div>
            <label htmlFor="quote-email" className="label">
              Email
            </label>
            <input
              id="quote-email"
              name="email"
              type="email"
              value={fields.email}
              onChange={(event) => setField("email", event.target.value)}
              autoComplete="email"
              required
              maxLength={254}
              className={inputClass}
              aria-describedby={
                state.fieldErrors?.email ? "quote-email-error" : undefined
              }
            />
            <FieldError state={state} name="email" />
          </div>

          <div>
            <label htmlFor="quote-phone" className="label">
              Phone <span className="normal-case tracking-normal">(optional)</span>
            </label>
            <input
              id="quote-phone"
              name="phone"
              type="tel"
              value={fields.phone}
              onChange={(event) => setField("phone", event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              maxLength={40}
              className={inputClass}
              aria-describedby={
                state.fieldErrors?.phone ? "quote-phone-error" : undefined
              }
            />
            <FieldError state={state} name="phone" />
          </div>

          <div>
            <label htmlFor="quote-county" className="label">
              County
            </label>
            <select
              id="quote-county"
              name="county"
              required
              value={fields.county}
              onChange={(event) => setField("county", event.target.value)}
              className={inputClass}
              aria-describedby={
                state.fieldErrors?.county ? "quote-county-error" : undefined
              }
            >
              <option value="" disabled>
                Choose a county
              </option>
              {COUNTY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError state={state} name="county" />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-start gap-3 text-sm leading-relaxed text-muted">
              <input
                type="checkbox"
                name="consent"
                required
                checked={fields.consent}
                onChange={(event) =>
                  setField("consent", event.target.checked)
                }
                aria-describedby={
                  state.fieldErrors?.consent ? "quote-consent-error" : undefined
                }
                className="mt-1 size-4 shrink-0 accent-heat"
              />
              <span>{QUOTE_CONSENT_TEXT}</span>
            </label>
            <FieldError state={state} name="consent" />
          </div>

          {state.status === "error" && state.message ? (
            <p
              className="sm:col-span-2 border border-heat/40 px-3 py-2 text-sm leading-relaxed text-heat"
              role="alert"
            >
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Sending" : "Request quotes"}
            </Button>
            <p className="max-w-md text-xs leading-relaxed text-muted">
              We do not sell your details. We store this request so we can
              follow it up and keep the consent record.
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
