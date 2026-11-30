import type { Metadata } from "next";
import Link from "next/link";
import {
  ContactEmail,
  LegalPage,
  LegalSection,
  legalLinkClass,
} from "@/components/legal-page";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The terms for using RetrofitIE, a free retrofit planning tool that is not SEAI and does not approve grants.",
  alternates: { canonical: absoluteUrl("/terms") },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro="These are the terms for using RetrofitIE. They are short because the service is simple: a free planning tool, not a grant application, a quote or professional advice."
    >
      <LegalSection title="Using the site">
        <p>
          By using RetrofitIE you agree to these terms. If you do not agree,
          please do not use the site.
        </p>
      </LegalSection>

      <LegalSection title="What the service is">
        <p>
          RetrofitIE turns answers about a home into an ordered retrofit plan,
          an estimate of which supports may apply, and a cost range for the
          work. It is free, needs no account, and stores questionnaire answers
          in your browser.
        </p>
      </LegalSection>

      <LegalSection title="Estimates, not advice">
        <p>
          Every figure on the site is an estimate or a reference figure from a
          public source. Cost ranges are not quotes. BER and bill figures are
          heuristics, not a BER assessment. Nothing on the site is engineering,
          financial, legal or tax advice.
        </p>
        <p>
          Check every figure against the source and get a written quote from a
          contractor before you spend money.
        </p>
      </LegalSection>

      <LegalSection title="No SEAI affiliation">
        <p>
          RetrofitIE is independent. It is not SEAI, does not act for SEAI, and
          cannot approve a grant, process an application or guarantee that a
          household qualifies for anything. Approval and payment are decided by
          SEAI under its own rules.
        </p>
      </LegalSection>

      <LegalSection title="Your answers">
        <p>
          You are responsible for the accuracy of the answers you enter. A plan
          built on wrong answers will be wrong. The planner labels assumptions
          and unverified rules, but it cannot know your house.
        </p>
        <p>
          A share link contains your answers in the URL fragment. Anyone with
          the link can read them, so share it carefully.
        </p>
      </LegalSection>

      <LegalSection title="Quote requests">
        <p>
          If you request quotes, you confirm that the contact details are yours
          and that you consent to them being shared with up to three local
          contractors. Contractors are independent businesses, not employees or
          agents of RetrofitIE. We do not guarantee a response, a price or the
          quality of any work.
        </p>
        <p>
          The privacy notice explains what is stored, who processes it and how
          to withdraw consent.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>You agree not to:</p>
        <ul className="grid list-disc gap-2 pl-5">
          <li>use the site for anything unlawful or misleading;</li>
          <li>
            scrape, copy or resell the config, content or code without
            permission;
          </li>
          <li>
            interfere with the site, its security or another person&apos;s use
            of it;
          </li>
          <li>submit someone else&apos;s contact details without consent.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Intellectual property">
        <p>
          The site, its design and its written content are owned by RetrofitIE
          or used with permission. You may read, print and share a plan for your
          own home. You may not copy the site or its config for a commercial
          product without written permission.
        </p>
        <p>
          Public source pages linked from the site remain the property of their
          publishers.
        </p>
      </LegalSection>

      <LegalSection title="Availability and changes">
        <p>
          The site is provided as it is and may be unavailable, change or be
          withdrawn at any time. Grant rules and figures change, so pages carry
          a last checked date. We do not promise that every page is current.
        </p>
      </LegalSection>

      <LegalSection title="Liability">
        <p>
          To the extent the law allows, RetrofitIE is not liable for loss caused
          by relying on an estimate, a cost range, a BER or bill figure, or a
          contractor&apos;s work. Nothing in these terms limits liability that
          cannot be limited by law, including liability for death or personal
          injury caused by negligence, or for fraud.
        </p>
      </LegalSection>

      <LegalSection title="Governing law">
        <p>
          These terms are governed by the laws of Ireland, and the courts of
          Ireland have jurisdiction over any dispute about them.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms can go to{" "}
          <ContactEmail fallback="the contact address once it is published" />. Read the{" "}
          <Link href="/privacy" className={legalLinkClass}>
            privacy notice
          </Link>{" "}
          and the{" "}
          <Link href="/disclaimer" className={legalLinkClass}>
            disclaimer
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
