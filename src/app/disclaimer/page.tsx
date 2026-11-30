import type { Metadata } from "next";
import Link from "next/link";
import {
  ContactEmail,
  LegalPage,
  LegalSection,
  legalLinkClass,
} from "@/components/legal-page";
import { config } from "@/lib/config";
import { formatIsoDate } from "@/lib/format";
import { absoluteUrl, DISCLAIMER } from "@/lib/site";

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "RetrofitIE is an independent planning tool. Grant amounts, eligibility, costs and BER estimates are estimates, not approval or advice.",
  alternates: { canonical: absoluteUrl("/disclaimer") },
};

export default function DisclaimerPage() {
  const { meta } = config;

  return (
    <LegalPage
      title="Disclaimer"
      intro={DISCLAIMER}
    >
      <LegalSection title="Not SEAI">
        <p>
          RetrofitIE is not SEAI and is not affiliated with SEAI. We do not
          submit applications, approve grants or act on SEAI&apos;s behalf.
        </p>
      </LegalSection>

      <LegalSection title="Grant amounts">
        <p>
          Grant amounts are set by SEAI and can change. A figure appears on this
          site only when it has a source, a quoted sentence from that source and
          a check date. Until then the page says the amount is being updated and
          leaves it out of every total.
        </p>
        <p>
          A published amount is a reference figure, not a promise. The amount
          you receive depends on the scheme, the measure, the work and
          SEAI&apos;s decision.
        </p>
      </LegalSection>

      <LegalSection title="Eligibility is not approval">
        <p>
          The planner reports the rules it can check as meets the rules, likely,
          unclear or not eligible. A rule with no verified threshold is reported
          as unclear rather than a pass. A match is not approval. SEAI decides,
          and for most grants approval has to be in place before any work
          starts.
        </p>
      </LegalSection>

      <LegalSection title="Costs are ranges">
        <p>
          Installed cost ranges are estimates before any grant. They are not
          quotes. The real price depends on the house, the contractor and what
          the work turns up. Get written quotes before you commit.
        </p>
      </LegalSection>

      <LegalSection title="BER and bill estimates">
        <p>
          BER band movement and annual bill savings are labelled heuristics, not
          a BER calculation or an energy model. They are shown as a range with a
          method note, and they are not a prediction of your bill.
        </p>
        <p>
          A BER assessment is a separate cost, carried out by a registered BER
          assessor. It is not a grant.
        </p>
      </LegalSection>

      <LegalSection title="Loans are repayable">
        <p>
          The low-cost home energy upgrade loan is borrowing, not a grant. You
          repay it with interest over the term the lender sets. The planner does
          not deduct a loan from the cost of the work.
        </p>
      </LegalSection>

      <LegalSection title="Contractors are independent">
        <p>
          RetrofitIE does not employ, vet or endorse contractors. If you consent
          to a quote request, your details may be shared with up to three local
          contractors. They are independent businesses, and any contract for
          work is between you and them.
        </p>
      </LegalSection>

      <LegalSection title="Sources and dates">
        <p>
          Every entry carries a source URL, a last checked date and a status.
          This site uses config version {meta.configVersion}, last checked{" "}
          {formatIsoDate(meta.lastVerified)}. The config gate fails a production
          build when a figure is unverified or stale.
        </p>
        <p>
          If a source changes, the page can be out of date until it is checked
          again. Always confirm the current terms on the source page.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about this disclaimer can go to{" "}
          <ContactEmail fallback="the contact address once it is published" />. Read the{" "}
          <Link href="/privacy" className={legalLinkClass}>
            privacy notice
          </Link>{" "}
          and the{" "}
          <Link href="/terms" className={legalLinkClass}>
            terms of use
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
