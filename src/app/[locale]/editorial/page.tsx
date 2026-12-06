import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { editorialServices, reviewBrand } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/editorial", "P/A Editorial — Review, Critique, Cite, and Circulate", "Research introductions, critical commentary, interviews, highlights, and archive integration for independent research, with the author's consent.");
}

export default async function Editorial({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  const ask = `mailto:${site.contactEmail}?subject=${encodeURIComponent("P/A Editorial enquiry")}`;
  return (
    <div lang="en">
      <PageHeader eyebrow="Editorial" title="P/A Editorial" lead={<p className="display text-[22px] text-blue md:text-[28px]">Review, Critique, Cite, and Circulate.</p>}>
        <p className="prose-block mt-6">
          Alongside research review, P/A Institute supports the scholarly circulation of independent research. Researchers whose work meets the conditions for public circulation may, with their consent, have it introduced on P/A Institute&apos;s official website and social media.
        </p>
      </PageHeader>

      <Section title="Research Circulation and Editorial Support">
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {editorialServices.map((s) => (
            <li key={s.name} className="bg-background p-5">
              <h3 className="font-medium">{s.name}</h3>
              <p className="mt-1 text-sm text-muted">{s.description}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Conditions">
        <ul className="list-dash max-w-[72ch]">
          <li>A feature requires the author&apos;s explicit permission for that use (website, social media, abstract and excerpts, full text). Each permission is separate and can be given or withheld independently.</li>
          <li>Features are chosen for research relevance and academic merit, including work that disagrees with P/A Institute.</li>
          <li><strong>Editorial features are not advertising.</strong> P/A Institute does not sell paid promotion presented as research introduction. If an advertisement or sponsored post is ever published, it will be labelled as such and kept separate from editorial features.</li>
          <li>Paying a review fee does not secure a favourable assessment, an academic citation, a feature, or any peer-review certification. Citation is made only on the grounds of research relevance and academic soundness.</li>
          <li>Copyright stays with the author; permissions given to P/A Institute are non-exclusive and limited to the uses named.</li>
        </ul>
        <p className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link href={l("/review/submit")}>Submit Your Research →</Link>
          <a href={ask}>Editorial enquiry by email →</a>
          <Link href={l("/review/integrity")}>Integrity and independence →</Link>
        </p>
      </Section>

      <Section title="Credit Score Communism System: planned connection" note="Not active. Described here so that what exists and what does not is clear.">
        <div className="prose-block space-y-3 text-sm">
          <p>The Credit Score Communism System (CSCS) is a research prototype. The Research Archive keeps its records in a form that could later connect to it: provenance of a work, contributions to it, evidence preservation by file hash, joint verification, contests and corrections, and shared use of research resources.</p>
          <p>No such connection is running. P/A Institute does not offer confidential evidence sharing or any financial guarantee through CSCS, and review results are never converted into an individual credit score.</p>
          <p><Link href={l("/infrastructure#cscs")}>Prepared record types and safeguards →</Link></p>
        </div>
      </Section>

      <Section title="Core Statement">
        <p className="display text-[26px] md:text-[36px]">{reviewBrand.core}</p>
        <p className="prose-block mt-4 text-muted">{reviewBrand.coreBody}</p>
      </Section>
    </div>
  );
}
