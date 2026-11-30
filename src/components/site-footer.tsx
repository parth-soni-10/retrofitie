import Link from "next/link";
import { config } from "@/lib/config";
import { formatIsoDate } from "@/lib/format";
import { DISCLAIMER, SITE } from "@/lib/site";

const pages = [
  { href: "/grants", label: "Grants" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/disclaimer", label: "Disclaimer" },
] as const;

export function SiteFooter() {
  const { meta } = config;

  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-10 border-b border-line py-12 lg:grid-cols-12">
          <div className="lg:col-span-2">
            <p className="label">Disclaimer</p>
          </div>
          <div className="lg:col-span-10">
            <p className="max-w-2xl text-[0.95rem] leading-relaxed text-ink">
              {DISCLAIMER}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
              {SITE.name} is not SEAI and is not affiliated with it. We do not
              submit grant applications on your behalf and we cannot approve you
              for anything.
            </p>
          </div>
        </div>

        <div className="grid gap-10 py-10 lg:grid-cols-12">
          <div className="lg:col-span-2">
            <p className="label">Colophon</p>
          </div>
          <div className="lg:col-span-10 grid gap-8 sm:grid-cols-3">
            <div>
              <p className="label">Set in</p>
              <p className="mt-2 text-sm text-ink">
                Bricolage Grotesque
                <br />
                IBM Plex Sans and Plex Mono
              </p>
            </div>
            <div>
              <p className="label">Data</p>
              <p className="mt-2 text-sm text-ink">
                Config v{meta.configVersion}
                <br />
                Verified {formatIsoDate(meta.lastVerified)}
              </p>
            </div>
            <div>
              <p className="label">Privacy</p>
              <p className="mt-2 text-sm text-ink">
                No accounts
                <br />
                No tracking cookies
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-line py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="label">
            {SITE.name} / Built in Ireland
          </p>
          <p className="label">
            Disclaimer {meta.disclaimerVersion}
          </p>
          <nav aria-label="Pages" className="flex flex-wrap gap-x-5 gap-y-2">
            {pages.map((page) => (
              <Link
                key={page.href}
                href={page.href}
                className="label rounded-sm transition-colors hover:text-ink"
              >
                {page.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
