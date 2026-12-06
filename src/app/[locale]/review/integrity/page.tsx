import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { integrityPolicies, verdictDisclaimer } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/review/integrity", "Research Integrity and Editorial Independence", "How P/A Research Review and P/A Editorial keep evaluation independent of payment, affiliation, and ideology.");
}

export default async function Integrity({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  return (
    <div lang="en">
      <PageHeader eyebrow="Research Review" title="Research Integrity and Editorial Independence" />
      <Section title="AI-assisted audit is not peer review">
        <div className="prose-block space-y-3">
          <p>P/A research audits are AI-assisted assessments carried out by P/A Institute. Formal peer review is review by an independent specialist outside P/A Institute; it is offered only as External Expert Review, and only when a qualified reviewer has agreed to take on the work.</p>
          <p>{verdictDisclaimer}</p>
          <p>When P/A Institute&apos;s representative is the author, the work is not formally reviewed by P/A Institute: formal review requires an independent external expert.</p>
        </div>
      </Section>
      <Section title="Policies">
        <dl className="grid max-w-[90ch] gap-x-8 gap-y-5 md:grid-cols-2">
          {integrityPolicies.map((p) => (
            <div key={p.name} className="border-t border-border pt-3">
              <dt className="font-medium">{p.name}</dt>
              <dd className="mt-1 text-sm text-muted">{p.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm"><Link href={l("/review")}>P/A Research Review →</Link> · <Link href={l("/editorial")}>P/A Editorial →</Link></p>
      </Section>
    </div>
  );
}
