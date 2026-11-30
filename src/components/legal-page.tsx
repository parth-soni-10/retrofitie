import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { config } from "@/lib/config";

const frame = "mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16";

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const { meta } = config;

  return (
    <div className={frame}>
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: title }]} />

      <header className="mt-8 max-w-3xl">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="label">Legal</p>
          <p className="label tabular-nums">Version {meta.disclaimerVersion}</p>
        </div>
        <h1 className="mt-5 max-w-[22ch] text-[2rem] leading-[0.98] text-ink sm:text-[2.8rem]">
          {title}
        </h1>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">{intro}</p>
      </header>

      <div className="mt-8 max-w-3xl border border-line px-4 py-4">
        <p className="label text-heat">Draft for legal review</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This page describes what the app actually does today. It has not been
          reviewed by a solicitor and will change before launch. It is not legal
          advice.
        </p>
      </div>

      <div className="mt-12 max-w-3xl">{children}</div>
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-10 border-t border-line pt-6 first:mt-0">
      <h2 className="text-xl text-ink sm:text-2xl">{title}</h2>
      <div className="mt-4 grid gap-4 text-[0.95rem] leading-relaxed text-muted">
        {children}
      </div>
    </section>
  );
}

/** The contact address, or a sentence-appropriate fallback when it is missing. */
export function ContactEmail({
  fallback = "not published yet",
}: {
  fallback?: ReactNode;
}) {
  const email = config.meta.contactEmail;

  if (!email) {
    return <span className="text-ink">{fallback}</span>;
  }

  return (
    <a
      href={`mailto:${email}`}
      className="break-all text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-heat"
    >
      {email}
    </a>
  );
}

export const legalLinkClass =
  "text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-heat";
