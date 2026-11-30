"use client";

import type { ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import type { Option } from "@/lib/questionnaire/questions";
import { NOT_SURE } from "@/lib/questionnaire/schema";

/**
 * Option rows and the "why we ask" disclosure.
 *
 * Native inputs, visually hidden, styled through peer and has selectors, so
 * keyboard behaviour and screen reader semantics are the browser's own. The
 * rows are hairlines rather than cards, per the design system.
 */

const rowClass =
  "group relative flex cursor-pointer items-start gap-4 border-b border-line py-4 pl-3 pr-2 transition-colors hover:bg-raised has-[:checked]:bg-raised has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-heat";

const markerClass =
  "mt-1 size-3 shrink-0 border border-muted transition-colors peer-checked:border-heat peer-checked:bg-heat";

/**
 * One row, shared by both input types. The input is passed in rather than
 * rendered here because radio and checkbox need different props, but the row
 * itself has to stay identical or the two drift apart.
 */
function OptionRow({ option, input }: { option: Option; input: ReactNode }) {
  return (
    <label className={rowClass}>
      {input}
      <span aria-hidden="true" className={markerClass} />
      <span className="min-w-0">
        <span className="block text-[0.95rem] leading-snug text-muted transition-colors peer-checked:text-ink">
          {option.label}
        </span>
        {option.note ? (
          <span className="mt-1 block text-sm leading-relaxed text-muted">
            {option.note}
          </span>
        ) : null}
      </span>
    </label>
  );
}

type RadioOptionsProps = {
  options: readonly Option[];
  registration: UseFormRegisterReturn;
  describedBy?: string;
};

/**
 * aria-invalid lives on nothing here on purpose: ARIA 1.2 does not support it
 * on the radio role, and the error is announced by the alert it describes.
 */
export function RadioOptions({
  options,
  registration,
  describedBy,
}: RadioOptionsProps) {
  return (
    <div className="border-t border-line">
      {options.map((option) => (
        <OptionRow
          key={option.value}
          option={option}
          input={
            <input
              type="radio"
              value={option.value}
              className="peer sr-only"
              aria-describedby={describedBy}
              {...registration}
            />
          }
        />
      ))}
    </div>
  );
}

type CheckboxOptionsProps = {
  options: readonly Option[];
  value: readonly string[];
  onChange: (next: string[]) => void;
  describedBy?: string;
};

export function CheckboxOptions({
  options,
  value,
  onChange,
  describedBy,
}: CheckboxOptionsProps) {
  function toggle(optionValue: string) {
    // "Not sure" and "none" answer the whole question, so they clear the
    // others. Any other choice clears them in turn.
    if (optionValue === NOT_SURE || optionValue === "none") {
      onChange(value.includes(optionValue) ? [] : [optionValue]);
      return;
    }

    const next = value.includes(optionValue)
      ? value.filter((item) => item !== optionValue)
      : [
          ...value.filter(
            (item) => item !== NOT_SURE && item !== "none",
          ),
          optionValue,
        ];

    onChange(next);
  }

  return (
    <div className="border-t border-line" role="group">
      {options.map((option) => (
        <OptionRow
          key={option.value}
          option={option}
          input={
            <input
              type="checkbox"
              value={option.value}
              checked={value.includes(option.value)}
              onChange={() => toggle(option.value)}
              className="peer sr-only"
              aria-describedby={describedBy}
            />
          }
        />
      ))}
    </div>
  );
}

export function WhyWeAsk({ children }: { children: ReactNode }) {
  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="label cursor-pointer list-none hover:text-ink">
        <span className="underline decoration-line underline-offset-4">
          Why we ask
        </span>
      </summary>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
        {children}
      </p>
    </details>
  );
}
