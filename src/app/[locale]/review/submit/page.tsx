import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { SubmissionForm } from "@/components/review/SubmissionForm";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/review/submit", "Submit Your Research — P/A Research Review", "Submit research to P/A Research Review. Affiliation, credentials, ideological alignment, and DOI are not required.");
}

export default async function Submit({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  return (
    <div lang="en">
      <PageHeader
        eyebrow="Research Review"
        title="Submit Your Research"
        lead="Institutional affiliation, academic credentials, ideological alignment, and DOI registration are not prerequisites for submission. Critical and dissenting work is welcome."
      />
      <Section title="Submission">
        <SubmissionForm to={site.contactEmail} />
      </Section>
      <Section title="What happens next">
        <ol className="max-w-[72ch] list-decimal space-y-2 pl-5 text-sm">
          <li>P/A Institute replies with a quotation for the requested service.</li>
          <li>Until a secure way to receive files exists, the assessment covers only work that is already public, or the abstract. P/A Institute will not ask you to email unpublished manuscripts, confidential material, or sensitive personal information.</li>
          <li>The assessment starts after you accept the quotation. Nothing you send is passed to external AI services unless you gave that consent.</li>
          <li>You receive the report and verdict. You may contest it or ask for corrections.</li>
          <li>Only if you gave the matching permission, and only after you approve the report, may the work appear on the website, on social media, or in the <Link href={l("/review/archive")}>Research Archive</Link>.</li>
        </ol>
        <p className="mt-4 text-sm"><Link href={l("/review/integrity")}>Research Integrity and Editorial Independence →</Link></p>
      </Section>
    </div>
  );
}
