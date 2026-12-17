import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { BookItem, PubItem } from "@/components/catalog";
import { formerProgrammeIds, programmeById, programmes } from "@/data/programmes";
import { nodeById } from "@/data/research/nodes";
import { crossProgrammesForArea } from "@/data/cross-programmes";
import { deployments } from "@/data/laboratory";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel, type ExperimentalResult } from "@/types/experiment";
import { bookById, records, type ProgrammeId } from "@/lib/catalog";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

// true: on Cloudflare (OpenNext) prerendered /ja pages were answered 404 with false; unknown ids still 404 via notFound().
export const dynamicParams = true;

export function generateStaticParams() {
  const ids = [...programmes.map((p) => p.id), ...Object.keys(formerProgrammeIds)];
  return locales.flatMap((locale) => ids.map((id) => ({ locale, id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const p = programmeById.get(id as ProgrammeId);
  return pageMetadata(locale as Locale, `/research/programmes/${id}`, p ? (locale === "ja" ? p.titleJa : p.title) : "Research", p ? p.summary[locale === "ja" ? "ja" : "en"] : undefined);
}

const outcomeLabel: Record<ExperimentalResult["hypothesisOutcome"], string> = {
  supported: "Hypothesis supported",
  "not-supported": "Hypothesis not supported",
  conditional: "Conditional",
  stop: "STOP",
  "negative-engineering": "Negative engineering result",
  "none-stated": "No outcome stated",
};

function ExperimentList({ items, locale }: { items: ExperimentalResult[]; locale: Locale }) {
  return (
    <ul className="list-dash text-sm">
      {items.map((e) => (
        <li key={e.id}>
          <Link href={`${localePrefix(locale)}/experiments#${e.id}`}>{e.title}</Link>{" "}
          <span className="mono text-xs text-muted">
            {evidenceClassLabel[e.evidenceClass]} · {e.experimentalState} · {outcomeLabel[e.hypothesisOutcome]}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

export default async function ProgrammePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  if (formerProgrammeIds[id]) permanentRedirect(`${localePrefix(locale)}/research/programmes/${formerProgrammeIds[id]}`);
  const p = programmeById.get(id as ProgrammeId);
  if (!p) notFound();
  const en = locale === "ja" ? "en" : undefined;

  const pubs = records
    .filter((r) => r.programmes.includes(p.id))
    .sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));
  const bookIds = [...new Set(pubs.map((r) => r.relatedBook).filter(Boolean) as string[])];
  const relatedBooks = bookIds.map((b) => bookById.get(b)).filter((b) => b !== undefined);

  const nodes = p.relatedNodes.map((n) => nodeById.get(n)).filter((n) => n !== undefined);
  const theory = nodes.filter((n) => (n.kind === "programme" || n.kind === "concept" || n.kind === "earlier") && !n.unrecovered);
  const external = nodes.filter((n) => n.kind === "external");
  const systems = nodes.filter((n) => n.kind === "system" && !n.unrecovered);
  const unrecovered = nodes.filter((n) => n.unrecovered);

  const linked = experiments.filter((e) => e.relatedNodes.some((n) => p.relatedNodes.includes(n)));
  const simulations = linked.filter((e) => e.evidenceClass === "simulation");
  const computational = linked.filter((e) => e.evidenceClass === "computational-experiment" || e.evidenceClass === "formal-model");
  const empirical = linked.filter((e) => e.evidenceClass === "physical-experiment" || e.evidenceClass === "secondary-data-analysis");
  const planned = linked.filter((e) => e.evidenceClass === "proposed-experiment" || e.experimentalState === "planned" || e.experimentalState === "not-conducted");

  return (
    <>
      <PageHeader eyebrow={locale === "ja" ? "研究領域" : "Research area"} title={locale === "ja" ? p.titleJa : p.title} lead={<p>{p.summary[locale === "ja" ? "ja" : "en"]}</p>}>
        {locale === "ja" && <p className="mt-1 text-sm text-muted" lang="en">{p.title}</p>}
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      {crossProgrammesForArea(p.id).map((c) => (
        <Section key={c.id} title={locale === "ja" ? "分野横断研究プログラム" : "Cross-Disciplinary Research Programme"}>
          <p className="serif text-lg"><Link href={`${localePrefix(locale)}/research/programmes/${c.id}`}>{locale === "ja" ? c.titleJa : c.title}</Link></p>
          <p className="mt-1 text-sm text-muted" lang={locale === "ja" ? "en" : undefined}>{c.proposition}</p>
        </Section>
      ))}
      <Section title={locale === "ja" ? "伝統的分野との接続" : "Connections to traditional fields"}>
        <p className="text-sm">{p.connections.map((c) => (locale === "ja" ? c.ja : c.en)).join(locale === "ja" ? "、" : "; ")}</p>
      </Section>
      <div lang={en}>
        <Section title="Scope">
          {p.scope.length > 0 ? (
            <>
              <ul className="list-dash prose-block">{p.scope.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="mt-3 text-xs text-muted">Scope as stated by the author ({p.scopeSource}).</p>
            </>
          ) : (
            <Empty>No scope statement has been supplied for this programme yet. Its publications are listed below; nothing further is described until the author supplies a statement.</Empty>
          )}
        </Section>
        {p.distinctions && (
          <Section title="Distinctions">
            <ul className="list-dash prose-block">{p.distinctions.map((s) => <li key={s}>{s}</li>)}</ul>
          </Section>
        )}

        {p.tools && p.tools.length > 0 && (
          <Section id="tools" title="Practice tools" note="Released tools for this area. A tool records practice; it does not show that the practice works.">
            <ul className="text-sm">
              {deployments.filter((d) => p.tools!.includes(d.id)).map((d) => (
                <li key={d.id} className="border-b border-border py-3">
                  <p className="font-medium">{d.url ? <a href={d.url} rel="noopener noreferrer">{d.title} ↗</a> : d.title}</p>
                  <p className="mono text-xs text-muted">{d.state}</p>
                  <p className="mt-1">{d.note}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section
          id="evidence"
          title="Kinds of work in this programme"
          note="Philosophical hypotheses, research plans, simulations, computational experiments, implemented systems and empirical results are listed separately. A simulation or computational result is not an empirical result about the world, and a philosophical hypothesis is not confirmed by being implemented."
        >
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="mb-2 font-semibold">Philosophical hypotheses and theory</h3>
              {theory.length || external.length ? (
                <ul className="list-dash text-sm">
                  {theory.map((n) => (
                    <li key={n.id}>
                      <Link href={`${localePrefix(locale)}/projects/${n.id}`}>{n.title}</Link>
                      {n.status ? <span className="text-muted"> — {n.status}</span> : null}
                    </li>
                  ))}
                  {external.map((n) => <li key={n.id} className="text-muted">Engages: {n.title}</li>)}
                </ul>
              ) : (
                <Empty>No theory record is linked to this programme yet; see its publications.</Empty>
              )}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Research plans</h3>
              {planned.length || unrecovered.length ? (
                <>
                  {planned.length > 0 && <ExperimentList items={planned} locale={locale} />}
                  {unrecovered.length > 0 && (
                    <ul className="list-dash mt-2 text-sm">
                      {unrecovered.map((n) => <li key={n.id}>{n.title} <span className="text-muted">— named; no public source recovered</span></li>)}
                    </ul>
                  )}
                </>
              ) : (
                <Empty>No planned or proposed experiment is recorded.</Empty>
              )}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Simulations</h3>
              {simulations.length ? <ExperimentList items={simulations} locale={locale} /> : <Empty>No simulation record is linked.</Empty>}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Computational experiments</h3>
              {computational.length ? <ExperimentList items={computational} locale={locale} /> : <Empty>No computational experiment is linked.</Empty>}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Implemented systems</h3>
              {systems.length ? (
                <ul className="list-dash text-sm">
                  {systems.map((n) => (
                    <li key={n.id}>
                      <Link href={`${localePrefix(locale)}/projects/${n.id}`}>{n.title}</Link>
                      {n.status ? <span className="text-muted"> — {n.status}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No implemented system is linked.</Empty>
              )}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Empirical results</h3>
              {empirical.length ? <ExperimentList items={empirical} locale={locale} /> : <Empty>No physical experiment or empirical data analysis is recorded for this programme.</Empty>}
            </div>
          </div>
        </Section>

        {relatedBooks.length > 0 && (
          <Section title={`Books (${relatedBooks.length})`} note="Books whose title matches a publication in this programme.">
            <ul>{relatedBooks.map((b) => <BookItem key={b.id} b={b} locale={locale} />)}</ul>
          </Section>
        )}

        <Section
          title={`Publications (${pubs.length})`}
          note="Philosophical and research texts by the author; not peer reviewed. Works registered from PhilArchive in December 2026 are assigned to areas by the author; earlier works are assigned by keywords in each title — an index aid, not the author's classification. A work may belong to several areas. Each title opens the work's own page."
        >
          {pubs.length ? <ul>{pubs.slice(0, 30).map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul> : <Empty>No publication title matches this programme.</Empty>}
          {pubs.length > 30 && (
            <p className="mt-4 text-sm"><Link href={`${localePrefix(locale)}/publications?programme=${p.id}`}>All {pubs.length} publications in this programme →</Link></p>
          )}
        </Section>
      </div>
    </>
  );
}
