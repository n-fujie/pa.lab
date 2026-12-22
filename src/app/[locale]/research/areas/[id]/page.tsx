import { WorkLink } from "@/components/catalog";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLink, PageHeader, Section } from "@/components/ui";
import { locales, localeHref, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { fullTitle, records } from "@/lib/catalog";
import { areaById, areas, areasOf, RESEARCH_TYPE, typeOf, type AreaId, type ResearchType } from "@/data/areas";
import { programmeById } from "@/data/programmes";
import { theories } from "@/data/theories";
import { isSuperseded } from "@/lib/press";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => areas.map((a) => ({ locale, id: a.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const a = areaById.get(id as AreaId);
  return a ? pageMetadata(locale as Locale, `/research/areas/${id}`, a.title, `${a.summary.en} Research by P/A Institute on ${a.terms.join(", ")}.`) : {};
}

export default async function AreaPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  const a = areaById.get(id as AreaId);
  if (!a) notFound();
  const ja = locale === "ja";
  const t = (e: string, j: string) => (ja ? j : e);
  const l = (p: string) => localeHref(locale, p);
  const en = ja ? "en" : undefined;

  const works = records.filter((r) => !isSuperseded(r) && areasOf(r.id).includes(a.id)).sort((x, y) => (y.publicationDate ?? "").localeCompare(x.publicationDate ?? ""));
  const primary = works.filter((r) => areasOf(r.id)[0] === a.id).length;
  const byType = works.reduce<Record<string, number>>((acc, r) => ((acc[typeOf(r.id)] = (acc[typeOf(r.id)] ?? 0) + 1), acc), {});
  const areaTheories = theories.filter((x) => x.areas.includes(a.id));
  const others = areas.filter((x) => x.id !== a.id);

  return (
    <>
      <PageHeader eyebrow={t("Research area", "研究領域")} title={ja ? a.titleJa : a.title} lead={<p>{a.summary[ja ? "ja" : "en"]}</p>}>
        <p className="mono mt-4 text-xs text-muted">
          {t(`${works.length} current works (${primary} with this as their main area)`, `現行の著作${works.length}件（うち主領域${primary}件）`)}
          {" · "}
          {Object.entries(byType).map(([k, n], i) => <span key={k}>{i ? " · " : ""}{RESEARCH_TYPE[k as ResearchType][ja ? "ja" : "en"]} {n}</span>)}
        </p>
      </PageHeader>

      <Section id="programmes" title={t("Research programmes", "研究プログラム")}>
        <ul className="space-y-2 text-sm">
          {a.programmes.map((p) => { const g = programmeById.get(p)!; return <li key={p}><Link href={l(`/research/programmes/${p}`)}>{ja ? g.titleJa : g.title}</Link> <span className="text-muted">— {g.summary[ja ? "ja" : "en"]}</span></li>; })}
        </ul>
      </Section>

      {areaTheories.length > 0 && (
        <Section id="theories" title={t("Theories", "理論")}>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm" lang={en}>
            {areaTheories.map((x) => <li key={x.id}><Link href={l(`/theories#${x.id}`)}>{x.title}</Link></li>)}
          </ul>
        </Section>
      )}

      <Section id="works" title={t("Recent works", "最近の著作")} note={t("Newest first. Areas are read from each work's content; a work may belong to several areas.", "新しい順。領域は各著作の内容から判定しており、1つの著作が複数の領域に属することがあります。")}>
        <ul lang={en}>
          {works.slice(0, 40).map((r) => (
            <li key={r.id} className="border-b border-border py-2 text-sm">
              <span className="mono mr-3 text-xs text-muted">{r.publicationDate ?? "—"}</span>
              <WorkLink id={r.id} locale={locale} className="text-foreground">{fullTitle(r)}</WorkLink>
              <span className="ml-2 text-xs text-muted">· {RESEARCH_TYPE[typeOf(r.id)][ja ? "ja" : "en"]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={`${l("/publications")}?area=${a.id}`}>{t(`Search all ${works.length} works in this area`, `この領域の全${works.length}件を検索`)}</ArrowLink></p>
      </Section>

      <Section id="other-areas" title={t("Other research areas", "他の研究領域")}>
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {others.map((x) => <li key={x.id}><Link href={l(`/research/areas/${x.id}`)}>{ja ? x.titleJa : x.title}</Link></li>)}
        </ul>
      </Section>
    </>
  );
}
