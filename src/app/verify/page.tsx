import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type {
  BerImpactEntry,
  CostEntry,
  EligibilityEntry,
  GrantEntry,
  HomeType,
} from "@/lib/config";
import { formatEur, formatIsoDate } from "@/lib/format";
import type { ChangeLogEntry } from "@/lib/verify/changelog";
import { NO_VALUE_RULE_TYPES, formatRuleValue } from "@/lib/verify/values";
import {
  HOME_TYPES,
  loadWorkbench,
  type EntryKind,
} from "@/lib/verify/workbench";
import { saveConfigEntry } from "./actions";

export const metadata: Metadata = {
  title: "Config workbench",
  robots: { index: false },
};

const frame = "mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16";
const inputClass =
  "w-full border border-line bg-raised px-3 py-2 font-mono text-sm text-ink placeholder:text-muted/60";

const HOME_LABELS: Record<HomeType, string> = {
  detached: "Detached",
  semi_detached: "Semi-detached",
  mid_terrace: "Mid-terrace",
  end_terrace: "End terrace",
  apartment: "Apartment",
  other: "Other",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function Banner({
  status,
  entry,
  message,
}: {
  status?: string;
  entry?: string;
  message?: string;
}) {
  if (!status) return null;

  if (status === "saved") {
    return (
      <p role="status" className="mt-8 border border-cold px-4 py-3 text-sm text-ink">
        Saved {entry}. The entry below shows its new status.
      </p>
    );
  }

  if (status === "quote") {
    return (
      <p role="alert" className="mt-8 border border-heat px-4 py-3 text-sm text-ink">
        Add the quoted wording from the source before saving {entry}.
      </p>
    );
  }

  return (
    <p role="alert" className="mt-8 border border-heat px-4 py-3 text-sm text-ink">
      {message ?? "Could not save."}
    </p>
  );
}

function changeSummary(change: ChangeLogEntry): string {
  const fields = change.changes.filter((item) => item.field !== "lastVerified");
  if (fields.length === 0) return "No stored figure changed.";

  const shown = fields
    .slice(0, 3)
    .map((item) => `${item.field}: ${item.from} to ${item.to}`);

  return `${shown.join("; ")}${
    fields.length > 3 ? `; and ${fields.length - 3} more` : ""
  }`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function Entry({
  kind,
  id,
  name,
  status,
  sourceUrl,
  sourceQuote,
  lastVerified,
  lastChange,
  summary,
  children,
}: {
  kind: EntryKind;
  id: string;
  name: string;
  status: "NEEDS_VERIFICATION" | "VERIFIED";
  sourceUrl: string | null;
  sourceQuote: string | null;
  lastVerified: string;
  lastChange?: ChangeLogEntry;
  summary: string;
  children: ReactNode;
}) {
  const checked = status === "VERIFIED";

  return (
    <li className="border-b border-line">
      <details>
        <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-4 gap-y-2 py-4">
          <span className={checked ? "label text-cold" : "label text-heat"}>
            {checked ? "Verified" : "Needs verification"}
          </span>
          <span className="flex-1 text-sm text-ink">{name}</span>
          <span className="label tabular-nums">{summary}</span>
          <span className="label">{id}</span>
        </summary>

        <div className="pb-6 pt-1 sm:pl-6">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="label">Source</span>
            {sourceUrl ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-xs text-cold underline decoration-line underline-offset-2 hover:decoration-cold"
              >
                {sourceUrl}
              </a>
            ) : (
              <span className="text-xs text-muted">
                No source URL recorded
              </span>
            )}
            <span className="label">
              Last checked {formatIsoDate(lastVerified)}
            </span>
          </div>

          {lastChange ? (
            <div className="mt-3 border-l border-line pl-3">
              <p className="label">
                Last change {formatIsoDate(lastChange.at)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {changeSummary(lastChange)}
              </p>
            </div>
          ) : null}

          <form action={saveConfigEntry} className="mt-5 grid max-w-2xl gap-4">
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={id} />
            {children}

            <Field label="Quoted wording from the source">
              <textarea
                name="quote"
                required
                rows={2}
                defaultValue={sourceQuote ?? ""}
                placeholder="Paste the sentence the figure comes from"
                className={inputClass}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit">Save</Button>
              <p className="max-w-sm text-xs leading-relaxed text-muted">
                Writes to /config. The entry is marked verified only when every
                figure in it is set.
              </p>
            </div>
          </form>
        </div>
      </details>
    </li>
  );
}

function Section({
  title,
  note,
  count,
  children,
}: {
  title: string;
  note: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-xl text-ink sm:text-2xl">{title}</h2>
        <span className="label tabular-nums">{count} entries</span>
      </div>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{note}</p>
      <ul className="mt-2">{children}</ul>
    </section>
  );
}

function GrantRow({
  entry,
  lastChange,
}: {
  entry: GrantEntry;
  lastChange?: ChangeLogEntry;
}) {
  return (
    <Entry
      kind="grant"
      id={entry.id}
      name={entry.name}
      status={entry.status}
      sourceUrl={entry.sourceUrl}
      sourceQuote={entry.sourceQuote}
      lastVerified={entry.lastVerified}
      lastChange={lastChange}
      summary={
        entry.amountEur === null
          ? "Amount pending"
          : formatEur(entry.amountEur)
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Amount (EUR)">
          <input
            name="amount"
            inputMode="decimal"
            defaultValue={entry.amountEur ?? ""}
            placeholder="blank until checked"
            className={inputClass}
          />
        </Field>
        <Field label="Amount type">
          <select
            name="amountType"
            defaultValue={entry.amountType ?? ""}
            className={inputClass}
          >
            <option value="">Not set</option>
            <option value="fixed">Fixed</option>
            <option value="per_unit">Per unit</option>
            <option value="percentage">Percentage</option>
            <option value="cap">Cap</option>
          </select>
        </Field>
        <Field label="Unit">
          <input
            name="unit"
            defaultValue={entry.unit ?? ""}
            placeholder="per home"
            className={inputClass}
          />
        </Field>
      </div>
    </Entry>
  );
}

function RuleSetRow({
  entry,
  lastChange,
}: {
  entry: EligibilityEntry;
  lastChange?: ChangeLogEntry;
}) {
  const valued = entry.rules.filter(
    (rule) => !NO_VALUE_RULE_TYPES.has(rule.type),
  );
  const pending = valued.filter((rule) => rule.value === null).length;

  return (
    <Entry
      kind="eligibility"
      id={entry.ruleSetId}
      name={`Eligibility: ${entry.grantId}`}
      status={entry.status}
      sourceUrl={entry.sourceUrl}
      sourceQuote={entry.sourceQuote}
      lastVerified={entry.lastVerified}
      lastChange={lastChange}
      summary={
        pending === 0
          ? "All thresholds set"
          : `${pending} of ${valued.length} thresholds pending`
      }
    >
      {entry.rules.map((rule) => (
        <div key={rule.id} className="grid gap-1">
          {NO_VALUE_RULE_TYPES.has(rule.type) ? (
            <p className="label">{rule.id} / decided by the answer</p>
          ) : (
            <Field label={`${rule.id} / ${rule.type}`}>
              <input
                name={`rule:${rule.id}`}
                defaultValue={formatRuleValue(rule.value)}
                className={inputClass}
              />
            </Field>
          )}
          <p className="text-xs leading-relaxed text-muted">{rule.note}</p>
        </div>
      ))}
    </Entry>
  );
}

function CostRow({
  entry,
  lastChange,
}: {
  entry: CostEntry;
  lastChange?: ChangeLogEntry;
}) {
  const priced = HOME_TYPES.filter((type) => {
    const [low, high] = entry.costRangeEur[type];
    return low !== null && high !== null;
  }).length;

  return (
    <Entry
      kind="cost"
      id={entry.id}
      name={entry.name}
      status={entry.status}
      sourceUrl={entry.sourceUrl}
      sourceQuote={entry.sourceQuote}
      lastVerified={entry.lastVerified}
      lastChange={lastChange}
      summary={`${priced} of ${HOME_TYPES.length} house types priced`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {HOME_TYPES.map((type) => {
          const [low, high] = entry.costRangeEur[type];

          return (
            <fieldset
              key={type}
              className="grid gap-2 border border-line px-3 py-3"
            >
              <legend className="label px-1">{HOME_LABELS[type]}</legend>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Low">
                  <input
                    name={`cost:${type}:low`}
                    inputMode="decimal"
                    defaultValue={low ?? ""}
                    className={inputClass}
                  />
                </Field>
                <Field label="High">
                  <input
                    name={`cost:${type}:high`}
                    inputMode="decimal"
                    defaultValue={high ?? ""}
                    className={inputClass}
                  />
                </Field>
              </div>
            </fieldset>
          );
        })}
      </div>
    </Entry>
  );
}

function BerRow({
  entry,
  lastChange,
}: {
  entry: BerImpactEntry;
  lastChange?: ChangeLogEntry;
}) {
  const values = [...entry.bandSteps, ...entry.annualSavingPercent];
  const set = values.filter((value) => value !== null).length;

  return (
    <Entry
      kind="ber"
      id={entry.id}
      name={entry.name}
      status={entry.status}
      sourceUrl={entry.sourceUrl}
      sourceQuote={entry.sourceQuote}
      lastVerified={entry.lastVerified}
      lastChange={lastChange}
      summary={`${set} of 4 figures set`}
    >
      <p className="text-xs leading-relaxed text-muted">{entry.method}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="grid gap-2 border border-line px-3 py-3">
          <legend className="label px-1">BER bands moved</legend>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Low">
              <input
                name="band:low"
                inputMode="decimal"
                defaultValue={entry.bandSteps[0] ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="High">
              <input
                name="band:high"
                inputMode="decimal"
                defaultValue={entry.bandSteps[1] ?? ""}
                className={inputClass}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="grid gap-2 border border-line px-3 py-3">
          <legend className="label px-1">Annual bill saved (%)</legend>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Low">
              <input
                name="saving:low"
                inputMode="decimal"
                defaultValue={entry.annualSavingPercent[0] ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="High">
              <input
                name="saving:high"
                inputMode="decimal"
                defaultValue={entry.annualSavingPercent[1] ?? ""}
                className={inputClass}
              />
            </Field>
          </div>
        </fieldset>
      </div>
    </Entry>
  );
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Development only: this page writes into the repository. Checked before
  // anything else, so a production build renders it as a 404 and never reads
  // the filesystem.
  if (process.env.NODE_ENV !== "development") notFound();

  const params = await searchParams;

  let data;
  try {
    data = await loadWorkbench();
  } catch (error) {
    return (
      <div className={frame}>
        <p className="label">Config workbench</p>
        <h1 className="mt-4 text-[2rem] leading-[0.98] text-ink">
          The config could not be read.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
          {error instanceof Error ? error.message : "Unknown error"}
        </p>
      </div>
    );
  }

  const { grants, ruleSets, costs, ber, changes } = data;
  const all = [...grants, ...ruleSets, ...costs, ...ber];
  const verified = all.filter((entry) => entry.status === "VERIFIED").length;

  const lastChanges = new Map<string, ChangeLogEntry>();
  for (const change of changes) lastChanges.set(change.entry, change);

  return (
    <div className={frame}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="label">Config workbench</p>
        <p className="label tabular-nums">
          {verified} / {all.length} verified
        </p>
      </div>

      <h1 className="mt-6 max-w-[18ch] text-[2rem] leading-[0.98] text-ink sm:text-[2.8rem]">
        Every figure we refused to guess.
      </h1>
      <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted">
        Development only. Each save writes straight to /config, records the
        quoted wording you paste, and marks the entry verified only once every
        figure in it is set. A blank field stays null: nothing here guesses.
      </p>

      <Banner
        status={one(params.status)}
        entry={one(params.entry)}
        message={one(params.message)}
      />

      <Section
        title="Grant amounts"
        note="One amount per grant. Leave the amount blank until you have read it on the source page."
        count={grants.length}
      >
        {grants.map((entry) => (
          <GrantRow
            key={entry.id}
            entry={entry}
            lastChange={lastChanges.get(`grant:${entry.id}`)}
          />
        ))}
      </Section>

      <Section
        title="Eligibility thresholds"
        note="One field per rule. Years are numbers, lists take comma separated values, and the BER target is written as the band (for example c2)."
        count={ruleSets.length}
      >
        {ruleSets.map((entry) => (
          <RuleSetRow
            key={entry.ruleSetId}
            entry={entry}
            lastChange={lastChanges.get(`eligibility:${entry.ruleSetId}`)}
          />
        ))}
      </Section>

      <Section
        title="Cost ranges"
        note="Installed cost before any grant, per house type, as a low and a high."
        count={costs.length}
      >
        {costs.map((entry) => (
          <CostRow
            key={entry.id}
            entry={entry}
            lastChange={lastChanges.get(`cost:${entry.id}`)}
          />
        ))}
      </Section>

      <Section
        title="BER and bill heuristics"
        note="These are estimates rather than sourced figures. They still need words to point at, and they are not rendered anywhere until set."
        count={ber.length}
      >
        {ber.map((entry) => (
          <BerRow
            key={entry.id}
            entry={entry}
            lastChange={lastChanges.get(`ber:${entry.id}`)}
          />
        ))}
      </Section>

      <p className="mt-10 border border-line px-4 py-3 text-xs leading-relaxed text-muted">
        Run npm run check:config after a session. In strict mode it fails on a
        verified entry with no quote, so a flip without evidence cannot reach a
        production build.
      </p>
    </div>
  );
}
