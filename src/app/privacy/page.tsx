import type { Metadata } from "next";
import Link from "next/link";
import {
  ContactEmail,
  LegalPage,
  LegalSection,
  legalLinkClass,
} from "@/components/legal-page";
import { config } from "@/lib/config";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "What RetrofitIE stores, how the questionnaire uses your browser, and what leaves your device.",
  alternates: { canonical: absoluteUrl("/privacy") },
};

export default function PrivacyPage() {
  const { meta } = config;

  return (
    <LegalPage
      title="Privacy notice"
      intro="What this site does with your answers and the small amount of data it needs to run. It is written in plain English because a privacy notice nobody reads is not much of a notice."
    >
      <LegalSection title="Who is responsible">
        <p>
          RetrofitIE operates this site and is the data controller for the
          personal data described in this notice. For anything in this notice,
          including a data protection request, contact <ContactEmail />.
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

      <LegalSection title="Analytics">
        <p>
          This version of the site does not run third-party analytics or
          advertising trackers. It sets no analytics cookies.
        </p>
        <p>
          Questionnaire answers and share-link fragments stay in your browser
          and are not sent to an analytics service.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          The site sets no cookies. The questionnaire uses local storage, not a
          cookie.
        </p>
      </LegalSection>

      <LegalSection title="The legal basis">
        <p>
          We rely on our legitimate interest in keeping the site available and
          safe. The questionnaire answers stay in your browser and are not sent
          to us.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <p>
          A questionnaire draft stays in your browser until you clear it. This
          site does not store your answers on a server.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          This site does not create an account or hold a server-side profile of
          you. If you believe we hold personal data about you, you can ask for
          access, correction, erasure, restriction or portability, or object to
          processing, using the contact address above.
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
          Cloudflare (hosting) processes requests for us. Its own notice
          describes where it processes data and what safeguards it uses. We do
          not send data to anyone else.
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
          handles data changes, this page and the version will change.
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
