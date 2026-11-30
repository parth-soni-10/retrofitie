import type { Metadata } from "next";
import { ResultView } from "@/components/result/result-view";
import { config } from "@/lib/config";
import { formatIsoDate } from "@/lib/format";
import { isQuoteStorageConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Your result",
  description:
    "Which supports may apply to your home, what each job could cost, and the order to do the work in.",
  robots: { index: false },
};

export default function ResultPage() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16">
      <header className="max-w-2xl">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="label">Survey result</p>
          <p className="label tabular-nums">
            Config {config.meta.configVersion} / Verified{" "}
            {formatIsoDate(config.meta.lastVerified)}
          </p>
        </div>
        <h1 className="mt-6 max-w-[20ch] text-[2rem] leading-[0.98] text-ink sm:text-[2.8rem]">
          The house, the supports, and the order.
        </h1>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">
          Read from your answers and the grant file. A figure appears only when
          it has a source, a quote and a check date. Where SEAI publishes a
          median, the page labels it SEAI median rather than presenting it as a
          range.
        </p>
      </header>

      <div className="mt-10 sm:mt-12">
        <ResultView quoteEnabled={isQuoteStorageConfigured()} />
      </div>
    </div>
  );
}
