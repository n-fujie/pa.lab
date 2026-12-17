import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { reviewedWorkById, reviewedWorks } from "@/data/review";
import { VerdictRecordView } from "@/components/review/VerdictRecordView";

// true: on Cloudflare (OpenNext) prerendered /ja pages were answered 404 with false; unknown ids still 404 via notFound().
export const dynamicParams = true;

export function generateStaticParams() {
  return locales.flatMap((locale) => reviewedWorks.map((w) => ({ locale, id: w.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const w = reviewedWorkById.get(id);
  if (!w) return {};
  const meta = pageMetadata(locale as Locale, `/review/archive/${id}`, w.title, w.abstract.slice(0, 300));
  return {
    ...meta,
    other: {
      citation_title: w.title,
      citation_author: w.authors.map((a) => a.name),
      citation_publication_date: w.publicationDate.replaceAll("-", "/"),
      citation_keywords: w.keywords.join("; "),
      ...(w.pdfUrl ? { citation_pdf_url: w.pdfUrl } : {}),
      ...(w.doi ? { citation_doi: w.doi } : {}),
    },
  };
}

export default async function ReviewedWorkPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const w = reviewedWorkById.get(id);
  if (!w) notFound();
  const l = (p: string) => localeHref(locale as Locale, p);
  const url = `${site.url}/review/archive/${w.id}`;
  const year = w.publicationDate.slice(0, 4);
  const citation = `${w.authors.map((a) => a.name).join(", ")} (${year}). ${w.title}. P/A Research Review, ${w.parr}.${w.doi ? ` https://doi.org/${w.doi}` : ` ${url}`}`;
  const rows: [string, React.ReactNode][] = [
    ["Author", w.authors.map((a) => a.name + (a.affiliation ? ` (${a.affiliation})` : "")).join("; ")],
    ["Publication date", w.publicationDate],
    ["P/A Research Identifier", <span key="p" className="mono">{w.parr}</span>],
    ["Manuscript SHA-256", <span key="h" className="mono break-all">{w.manuscriptSha256}</span>],
    ["Review scope", w.reviewScope.join("; ")],
    ["Review status", w.reviewStatus],
    ["Review method", w.reviewMethod],
    ["Keywords", w.keywords.join("; ")],
    ["DOI", w.doi ? <a key="d" href={`https://doi.org/${w.doi}`} rel="noopener noreferrer">{w.doi}</a> : "None registered"],
  ];
  return (
    <div lang="en">
      <PageHeader eyebrow="Research Archive" title={w.title} lead={w.authors.map((a) => a.name).join(", ")} />
      <Section title="Abstract"><p className="prose-block">{w.abstract}</p></Section>
      <Section title="Record">
        <dl className="max-w-[80ch] text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 border-b border-border py-2 sm:grid-cols-[14rem_1fr]">
              <dt className="text-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          {w.pdfUrl && <a href={w.pdfUrl}>PDF ↓</a>}
          {w.philpapersUrl && <a href={w.philpapersUrl} rel="noopener noreferrer">PhilPapers ↗</a>}
          {w.philarchiveUrl && <a href={w.philarchiveUrl} rel="noopener noreferrer">PhilArchive ↗</a>}
        </p>
      </Section>
      <Section title="Verdicts" note="One verdict per audit, each with its grounds. Quality, theoretical validity, scientific support, and readiness for circulation are judged separately.">
        {w.verdicts.length ? <div className="grid gap-4 md:grid-cols-2">{w.verdicts.map((r) => <VerdictRecordView key={r.auditId + r.date} r={r} />)}</div> : <p className="text-muted">No verdict recorded.</p>}
      </Section>
      <Section title="Author-approved review report">
        {w.report ? <div className="prose-block whitespace-pre-line">{w.report}</div> : <p className="text-muted">The author did not approve publication of the report.</p>}
        <p className="mt-3 text-xs text-muted">AI-assisted research audit by P/A Institute. Not a journal acceptance and not formal peer review.</p>
      </Section>
      {w.history.length > 0 && (
        <Section title="Review history, contests and corrections">
          <ul className="list-dash text-sm">{w.history.map((h, i) => <li key={i}><span className="mono">{h.date}</span> · {h.kind} · {h.note}</li>)}</ul>
        </Section>
      )}
      <Section title="Cite">
        <p className="prose-block mono text-sm">{citation}</p>
        <p className="mt-6 text-sm"><Link href={l("/review/archive")}>Research Archive →</Link></p>
      </Section>
    </div>
  );
}
