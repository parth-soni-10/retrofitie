import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signOutAdmin, updateLeadStatus } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import {
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
} from "@/lib/leads/schema";
import { listLeads } from "@/lib/leads/store";
import type { LeadRow } from "@/lib/leads/types";
import { formatAnswer, questions } from "@/lib/questionnaire/questions";
import { answersSchema } from "@/lib/questionnaire/schema";
import {
  isAdminLoginConfigured,
  isQuoteStorageConfigured,
} from "@/lib/supabase/config";
import { getAdminSession } from "@/lib/supabase/server";

export const instant = false;

export const metadata: Metadata = {
  title: "Quote requests",
  robots: { index: false, follow: false },
};

const VERDICT_LABELS: Record<string, string> = {
  eligible: "Meets the rules",
  likely: "Likely to qualify",
  unclear: "Unclear",
  not_eligible: "Not eligible",
};

const dateTimeFormatter = new Intl.DateTimeFormat("en-IE", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

function countyLabel(county: string): string {
  return county.charAt(0).toUpperCase() + county.slice(1);
}

function SetupPanel({ missingServiceKey }: { missingServiceKey: boolean }) {
  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-16 sm:px-8">
      <p className="label">Admin</p>
      <h1 className="mt-4 text-[2rem] leading-[0.98] text-ink sm:text-[2.6rem]">
        The quote inbox is not connected yet.
      </h1>
      <div className="mt-6 border border-line px-5 py-5">
        <p className="text-sm leading-relaxed text-muted">
          Phase 4 needs a Supabase project, the lead table migration and the
          server environment variables before requests can be stored or read.
        </p>
        <p className="mt-3 font-mono text-xs leading-relaxed text-ink">
          SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
          ADMIN_EMAIL
        </p>
        {missingServiceKey ? (
          <p className="mt-2 text-sm leading-relaxed text-heat">
            The service role key is missing. It is server-only and must never
            be exposed with a NEXT_PUBLIC name.
          </p>
        ) : null}
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Apply{" "}
          <code className="font-mono text-xs">
            supabase/migrations/20261130000000_phase4_quotes.sql
          </code>
          , then set <code className="font-mono text-xs">ADMIN_EMAIL</code> to
          the mailbox that will sign in. The first magic link creates that
          Supabase user. The README has the full setup order.
        </p>
      </div>
      <Link href="/" className="label mt-8 inline-block underline">
        Back to RetrofitIE
      </Link>
    </main>
  );
}

function LeadCard({ lead, index }: { lead: LeadRow; index: number }) {
  const parsedAnswers = answersSchema.safeParse(lead.answers);
  const planSteps = Array.isArray(lead.plan?.plan) ? lead.plan.plan : [];

  return (
    <li className="border-b border-line">
      <details open={index === 0} className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-4 gap-y-1 px-1 py-4 marker:hidden">
          <span className="min-w-0 flex-1 text-sm leading-snug text-ink">
            {lead.name}
          </span>
          <span className="label">{countyLabel(lead.county)}</span>
          <span className="label text-heat">
            {LEAD_STATUS_LABELS[lead.status]}
          </span>
          <span className="label tabular-nums">
            {formatDateTime(lead.created_at)}
          </span>
        </summary>

        <div className="border-t border-line px-1 py-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="label">Contact</p>
              <p className="mt-2 text-sm text-ink">{lead.name}</p>
              <a
                href={`mailto:${lead.email}`}
                className="mt-1 block break-all text-sm text-heat underline"
              >
                {lead.email}
              </a>
              {lead.phone ? (
                <a
                  href={`tel:${lead.phone}`}
                  className="mt-1 block text-sm text-muted underline"
                >
                  {lead.phone}
                </a>
              ) : (
                <p className="mt-1 text-sm text-muted">No phone number</p>
              )}
              <p className="mt-1 text-sm text-muted">
                {countyLabel(lead.county)}
              </p>
            </div>

            <div>
              <p className="label">Record</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Stored {formatDateTime(lead.created_at)}. Config{" "}
                {lead.config_version}. Source {lead.source}.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Consent at {formatDateTime(lead.consent_at)}.
              </p>
              <p className="mt-3 border-l border-line pl-3 text-xs leading-relaxed text-muted">
                {lead.consent_text}
              </p>
            </div>
          </div>

          <form
            action={updateLeadStatus}
            className="mt-6 flex flex-wrap items-end gap-3 border-t border-line pt-5"
          >
            <input type="hidden" name="id" value={lead.id} />
            <div>
              <label htmlFor={`status-${lead.id}`} className="label">
                Status
              </label>
              <select
                id={`status-${lead.id}`}
                name="status"
                defaultValue={lead.status}
                className="mt-2 h-9 border border-line bg-raised px-3 text-sm text-ink outline-none focus:border-heat"
              >
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {LEAD_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Save status
            </Button>
          </form>

          <div className="mt-6">
            <p className="label">Plan snapshot</p>
            {planSteps.length > 0 ? (
              <ol className="mt-2 border-t border-line">
                {planSteps.map((step, position) => (
                  <li
                    key={`${step.grantId}-${position}`}
                    className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line py-2"
                  >
                    <span className="label tabular-nums">
                      {String(position + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 text-sm leading-snug text-ink">
                      {step.name}
                    </span>
                    <span className="label">
                      {VERDICT_LABELS[step.verdict] ?? step.verdict}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-muted">No plan steps stored.</p>
            )}
          </div>

          <div className="mt-6">
            <p className="label">Answers</p>
            {parsedAnswers.success ? (
              <dl className="mt-2 grid gap-x-5 gap-y-3 sm:grid-cols-2">
                {questions.map((question) => (
                  <div key={question.id}>
                    <dt className="label">{question.prompt}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-ink">
                      {formatAnswer(
                        question,
                        parsedAnswers.data[
                          question.id as keyof typeof parsedAnswers.data
                        ],
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-sm text-muted">
                The stored answers could not be read.
              </p>
            )}
          </div>

          {lead.notes ? (
            <div className="mt-6">
              <p className="label">Notes</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {lead.notes}
              </p>
            </div>
          ) : null}
        </div>
      </details>
    </li>
  );
}

type AdminPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  // Leads are live and the dates are formatted at request time. Without this,
  // Next tries to prerender the page and rejects `new Date()` in formatDateTime.
  await connection();

  const params = await searchParams;

  if (!isAdminLoginConfigured()) {
    return <SetupPanel missingServiceKey={false} />;
  }

  if (!isQuoteStorageConfigured()) {
    return <SetupPanel missingServiceKey />;
  }

  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  let leads: LeadRow[] | null = null;
  let loadError = false;

  try {
    leads = await listLeads();
  } catch {
    loadError = true;
  }

  const newCount = leads?.filter((lead) => lead.status === "new").length ?? 0;

  return (
    <main className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label">Admin / quote inbox</p>
          <h1 className="mt-4 text-[2rem] leading-[0.98] text-ink sm:text-[2.8rem]">
            Quote requests.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
            Signed in as {session.email}. Contact details are visible only here
            and are never exposed through the public anon key.
          </p>
        </div>
        <form action={signOutAdmin}>
          <Button type="submit" variant="secondary" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      {params.error === "update" ? (
        <p
          className="mt-6 border border-heat/40 px-3 py-2 text-sm leading-relaxed text-heat"
          role="alert"
        >
          The status could not be saved. Try again.
        </p>
      ) : null}

      {loadError ? (
        <p
          className="mt-6 border border-heat/40 px-3 py-2 text-sm leading-relaxed text-heat"
          role="alert"
        >
          The quote requests could not be loaded. Check the Supabase service key
          and the migration, then reload.
        </p>
      ) : (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-px border border-line bg-line">
            <div className="bg-ground px-4 py-4">
              <dt className="label">Requests</dt>
              <dd className="mt-2 font-mono text-xl tabular-nums text-ink">
                {leads?.length ?? 0}
              </dd>
            </div>
            <div className="bg-ground px-4 py-4">
              <dt className="label">New</dt>
              <dd className="mt-2 font-mono text-xl tabular-nums text-ink">
                {newCount}
              </dd>
            </div>
          </dl>

          {!leads || leads.length === 0 ? (
            <p className="mt-8 border border-line px-5 py-8 text-sm leading-relaxed text-muted">
              No quote requests yet. They will appear here after the result page
              form is used.
            </p>
          ) : (
            <ol className="mt-8 border-t border-line">
              {leads.map((lead, index) => (
                <LeadCard key={lead.id} lead={lead} index={index} />
              ))}
            </ol>
          )}
        </>
      )}

      <Link href="/" className="label mt-8 inline-block underline">
        Back to RetrofitIE
      </Link>
    </main>
  );
}
