import Link from "next/link";
import { localeHref } from "@/lib/i18n/config";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { identity } from "@/data/programmes";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/about", "About");
}

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  const ja = locale === "ja";
  const org = {
    "@context": "https://schema.org",
    "@type": "ResearchOrganization",
    name: identity.name,
    description: identity.description.join(" "),
    founder: {
      "@type": "Person",
      name: identity.person,
      jobTitle: identity.role,
      sameAs: [site.orcid, site.philpapers, site.github, ...site.social.map((s) => s.url)],
      identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0003-0435-181X" },
    },
  };
  return (
    <>
      <JsonLd data={org} />
      <PageHeader eyebrow={ja ? "概要" : "About"} title={identity.name} lead={<p>{identity.expansion}</p>}>
        <p className="eyebrow mt-4">{ja ? identity.taglineJa : identity.tagline}</p>
      </PageHeader>
      <Section title={ja ? "研究所" : "The Institute"}>
        <div className="prose-block space-y-3">{(ja ? identity.descriptionJa : identity.description).map((p) => <p key={p}>{p}</p>)}</div>
        <p className="mt-4 text-sm"><Link href={l("/community")}>{ja ? "共同体の活動" : "The community and its programmes"} →</Link> · <Link href={l("/join")}>Join P/A →</Link></p>
      </Section>
      <Section title={ja ? "創設者" : "Founder"}>
        <p className="text-lg" lang="en">{identity.person}</p>
        <p className="text-muted">{ja ? identity.founderRoleJa : identity.founderRole}</p>
        <p className="text-sm text-muted" lang="en">{identity.role}</p>
      </Section>
      <UntranslatedNotice locale={locale} />
      <div lang={ja ? "en" : undefined}>
        <Section title="Institutional note">
          <p className="prose-block">
            P/A Institute is an independent research institute founded by Naoto Fujie. It is not a university, a university department, or a
            degree-granting body, and it has no institutional affiliation with a university. The research is self-directed and self-funded. Institutional
            affiliations, academic degrees, appointments, or awards are not claimed beyond what is verifiable.
          </p>
          <p className="prose-block mt-3 text-sm text-muted">
            This site was previously published as “{identity.formerName}”. Earlier pages and links remain available at their original addresses or redirect to
            their current location.
          </p>
          <p className="mt-3 text-sm"><Link href={l("/institute")}>Verification status and site separation →</Link></p>
        </Section>
        <Section title="Contact">
          <p><a href={`mailto:${site.contactEmail}`} className="mono">{site.contactEmail}</a></p>
          <p className="mt-2 text-sm"><Link href={l("/contact")}>Criticism and corrections →</Link></p>
        </Section>
        <Section title="Identifiers and profiles">
          <ul className="list-dash text-sm">
            <li><a href={site.orcid} rel="noopener noreferrer">ORCID 0009-0003-0435-181X ↗</a></li>
            <li><a href={site.philpapers} rel="noopener noreferrer">PhilPapers ↗</a></li>
            <li><a href={site.github} rel="noopener noreferrer">GitHub ↗</a></li>
            {site.social.map((s) => <li key={s.url}><a href={s.url} rel="noopener noreferrer">{s.label} ↗</a></li>)}
          </ul>
        </Section>
      </div>
    </>
  );
}
