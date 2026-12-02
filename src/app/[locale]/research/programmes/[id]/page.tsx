import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { PubItem } from "@/components/catalog";
import { programmeById, programmes } from "@/data/programmes";
import { nodeById } from "@/data/research/nodes";
import { records, type ProgrammeId } from "@/lib/catalog";
import { locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => programmes.map((p) => ({ locale, id: p.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const p = programmeById.get(id as ProgrammeId);
  return pageMetadata(locale as Locale, `/research/programmes/${id}`, p?.title ?? "Research", p?.scope.join(", "));
}

export default async function ProgrammePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  const p = programmeById.get(id as ProgrammeId);
  if (!p) notFound();
  const pubs = records.filter((r) => r.programmes.includes(p.id));
  const en = locale === "ja" ? "en" : undefined;

  return (
    <>
      <PageHeader eyebrow="Research programme" title={p.title}>
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <div lang={en}>
        <Section title="Scope">
          <ul className="list-dash prose-block">{p.scope.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="mt-3 text-xs text-muted">Scope as stated by the author (site brief, 1 December 2026).</p>
        </Section>
        {p.distinctions && (
          <Section title="Distinctions">
            <ul className="list-dash prose-block">{p.distinctions.map((s) => <li key={s}>{s}</li>)}</ul>
          </Section>
        )}
        {p.relatedNodes.length > 0 && (
          <Section title="Related research records">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {p.relatedNodes.map((n) => {
                const node = nodeById.get(n);
                if (!node) return null;
                return <li key={n}>{node.kind === "external" ? node.title : <Link href={`/${locale}/projects/${n}`}>{node.title}</Link>}</li>;
              })}
            </ul>
          </Section>
        )}
        <Section
          title={`Publications (${pubs.length})`}
          note="Assigned by keywords in each title — an index aid, not a classification made by the author. A work may belong to several programmes."
        >
          <ul>{pubs.slice(0, 30).map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul>
          {pubs.length > 30 && (
            <p className="mt-4 text-sm"><Link href={`/${locale}/publications?programme=${p.id}`}>All {pubs.length} publications in this programme →</Link></p>
          )}
        </Section>
      </div>
    </>
  );
}
