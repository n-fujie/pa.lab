import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { reviewedWorks } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/review/archive", "Research Archive — P/A Research Review", "Reviewed research published with its authors' permission.");
}

export default async function Archive({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  return (
    <div lang="en">
      <PageHeader
        eyebrow="Research Review"
        title="Research Archive"
        lead="Reviewed research whose authors permitted publication. Each work gets a permanent page with a P/A Research Review identifier (PARR), the SHA-256 hash of the reviewed manuscript, the review scope, status and method, the author-approved report, and citation information. A DOI is optional and can be added later without changing the page."
      />
      <Section title="Works">
        {reviewedWorks.length === 0 ? (
          <p className="prose-block text-muted">No reviewed works have been published yet.</p>
        ) : (
          <ul>
            {reviewedWorks.map((w) => (
              <li key={w.id} className="border-b border-border py-4">
                <p className="nav-mono text-muted">{w.parr} · {w.publicationDate}{w.verdicts.length ? ` · ${w.verdicts.map((v) => `[ ${v.verdict} ]`).join(" ")}` : ""}</p>
                <h2 className="serif mt-1 text-lg"><Link href={l(`/review/archive/${w.id}`)} className="text-foreground">{w.title}</Link></h2>
                <p className="text-sm text-muted">{w.authors.map((a) => a.name).join(", ")}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 max-w-[72ch] text-xs text-muted">PARR identifiers are a separate sequence from the PAID identifiers of P/A Institute&apos;s own works.</p>
      </Section>
    </div>
  );
}
