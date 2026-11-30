import type { Metadata } from "next";
import Link from "next/link";
import {
  ContactEmail,
  LegalPage,
  LegalSection,
  legalLinkClass,
} from "@/components/legal-page";
import { config } from "@/lib/config";
import { QUOTE_CONSENT_TEXT } from "@/lib/leads/schema";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "What RetrofitIE stores, why a quote request needs your details, who they are shared with, and how long they are kept.",
  alternates: { canonical: absoluteUrl("/privacy") },
};

export default function PrivacyPage() {
  const { meta } = config;

  return (
    <LegalPage
      title="Privacy notice"
      intro="What this site does with your answers, your quote request, and the small amount of data it needs to run. It is written in plain English because a privacy notice nobody reads is not much of a notice."
    >
      <LegalSection title="Who is responsible">
        <p>
          RetrofitIE operates this site. For anything in this notice, the
          contact address is <ContactEmail />.
        </p>
        <p>
          RetrofitIE is an independent planning tool. It is not SEAI and is not
          affiliated with SEAI.
        </p>
      </LegalSection>

      <LegalSection title="The questionnaire">
        <p>
          Your answers are saved in this browser only, under the local storage
          key{" "}
          <code className="font-mono text-xs text-ink">
            retrofitie.questionnaire.v1
          </code>
          . They are not sent to a server while you use the questionnaire.
        </p>
        <p>
          A share link puts the answers into the part of the URL after the #.
          Browsers do not send that part to a server. Anyone who has the link
          can read the answers, so only share it with someone you trust.
        </p>
        <p>
          Clearing this site&apos;s data, or starting again, removes the saved
          draft from this browser.
        </p>
      </LegalSection>

      <LegalSection title="Quote requests">
        <p>
          A quote request sends us the name, email address, optional phone
          number and county you enter, together with your questionnaire
          answers, a snapshot of the plan and figures you saw, the consent
          record and the time of the request.
        </p>
        <p>
          The request is stored in a PostgreSQL database hosted by Supabase. A
          notification email is sent through Resend. Only a mailbox on the
          administrator allowlist can sign in to read requests, using a magic
          link sent by Supabase Auth.
        </p>
        <p>
          With your consent, the request can be shared with up to three local
          contractors so they can contact you about a quote. We do not sell your
          details and we do not share them for anything else. The consent
          wording on the form is:
        </p>
        <blockquote className="border-l-2 border-heat pl-4 text-sm leading-relaxed text-ink">
          {QUOTE_CONSENT_TEXT}
        </blockquote>
        <p>
          You can withdraw consent at any time. Withdrawing it stops future
          sharing. It does not undo sharing that has already happened.
        </p>
      </LegalSection>

      <LegalSection title="Analytics">
        <p>
          The site uses Vercel Analytics to count aggregate events such as{" "}
          <code className="font-mono text-xs text-ink">
            funnel_complete_fabric
          </code>
          . The event name is the whole payload: no answers, no identifiers, no
          custom properties and no cookies.
        </p>
        <p>
          Page view URLs have the fragment removed before they are sent, so a
          share link&apos;s answers do not reach analytics.
        </p>
        <p>There are no advertising trackers on the site.</p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          The public site sets no cookies. Supabase sets session cookies only
          when an administrator signs in. The questionnaire uses local storage,
          not a cookie.
        </p>
      </LegalSection>

      <LegalSection title="The legal basis">
        <p>
          For a quote request and contractor sharing, we rely on your consent.
          For running and securing the site, we rely on our legitimate interest
          in keeping it available and safe.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <p>
          Automated deletion is not running yet, so we do not currently enforce
          a retention period for quote requests. A request stays in the
          database until an administrator removes it manually.
        </p>
        <p>
          Before launch, we will set a retention period, add and test a
          scheduled deletion job, and update this notice. Do not treat any
          retention period as live until this notice says it is.
        </p>
        <p>
          A questionnaire draft stays in your browser until you clear it. An
          administrator session ends when the session expires or the
          administrator signs out.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          Under the GDPR you can ask for access to your data, correction,
          erasure, restriction or portability, and you can object to processing
          or withdraw consent. Use the contact address above.
        </p>
        <p>
          You can also complain to the Data Protection Commission at{" "}
          <a
            href="https://www.dataprotection.ie/"
            target="_blank"
            rel="noopener noreferrer"
            className={legalLinkClass}
          >
            dataprotection.ie
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Who processes data for us">
        <p>
          Supabase (database), Resend (email delivery) and Vercel (hosting and
          aggregate analytics) process data for us. Their own notices describe
          where they process data and what safeguards they use. We do not send
          data to anyone else except the contractors you consent to.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          The service is for homeowners and is not intended for anyone under 18.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          This notice is version {meta.disclaimerVersion}. If the way the site
          handles data changes, this page and the version will change. The page
          is a draft and will be reviewed before launch.
        </p>
        <p>
          Read the{" "}
          <Link href="/terms" className={legalLinkClass}>
            terms of use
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
