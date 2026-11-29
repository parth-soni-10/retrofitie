import { Plus } from "lucide-react";

export type FaqItem = {
  question: string;
  answer: string;
};

/**
 * Native <details>, so it works without JavaScript and keeps keyboard support
 * for free. Numbered because an appendix is a real sequence.
 */
export function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((item, index) => (
        <details key={item.question} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-start gap-4 py-5 marker:content-none sm:gap-6 [&::-webkit-details-marker]:hidden">
            <span className="label w-6 shrink-0 pt-1 tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="flex-1 text-[1rem] leading-snug text-ink">
              {item.question}
            </span>
            <Plus
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45 group-open:text-heat"
            />
          </summary>
          <p className="max-w-2xl pb-6 pl-10 text-sm leading-relaxed text-muted sm:pl-[3.25rem]">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
