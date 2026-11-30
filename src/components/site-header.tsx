import Link from "next/link";
import { DataFreshness } from "@/components/data-freshness";
import { buttonVariants } from "@/components/ui/button";
import { config } from "@/lib/config";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/grants", label: "Grants" },
  { href: "/#method", label: "Method" },
  { href: "/#catalogue", label: "Catalogue" },
  { href: "/#appendix", label: "Appendix" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          href="/"
          className="flex items-baseline gap-3 rounded-sm text-ink"
        >
          <span className="font-display text-[1.15rem] font-semibold tracking-tight">
            {SITE.name}
          </span>
          <span className="label hidden sm:inline">
            Report {config.meta.configVersion}
          </span>
        </Link>

        <nav
          aria-label="Sections"
          className="hidden items-center gap-7 md:flex"
        >
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="label rounded-sm transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/check"
          className={cn(buttonVariants({ size: "sm" }), "shrink-0")}
        >
          Start the check
        </Link>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1240px] items-center px-5 py-2 sm:px-8">
          <DataFreshness lastVerified={config.meta.lastVerified} />
        </div>
      </div>
    </header>
  );
}
