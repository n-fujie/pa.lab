import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { programmes, traditionalFields, programmeById } from "@/data/programmes";
import { sections } from "@/data/research/sections";
import { records, researchInProgress } from "@/lib/catalog";
import { areas, areasOf } from "@/data/areas";
import { crossProgrammes } from "@/data/cross-programmes";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/research", "Research", "Research areas of P/A Institute: artificial intelligence and autonomous science, technology and engineering, neurotechnology and embodied control, philosophy and scientific method, consciousness and intelligence, political economy and technological society.");
}

export default async function ResearchIndex({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const en = locale === "ja" ? "en" : undefined;
  return (
    <>
      <PageHeader
        eyebrow={locale === "ja" ? "研究" : "Research"}
        title={locale === "ja" ? "研究" : "Research"}
        lead={
          locale === "ja" ? (
            <p>入口となる6つの研究領域と、その背後にある9つの研究プログラム、それらを横断する研究プログラム。閉じた哲学体系でも、必須の発展段階でもありません。各ページでは、哲学理論・仮説と研究計画・シミュレーション・実装済みシステム・技術構想を区別して示します。</p>
          ) : (
            <p>
              Six research areas as general entry points, the nine research programmes behind them, and cross-disciplinary programmes that run across them. They are not a closed
              philosophical system and not a mandatory developmental hierarchy. Each page separates philosophical theory, hypotheses and research plans, simulations, implemented
              systems and technology concepts that have not been built.
            </p>
          )
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <Section id="areas" title={locale === "ja" ? "研究領域" : "Research Areas"} note={locale === "ja" ? "各著作の内容（要旨・本文）から判定した6つの入口。1つの著作が複数の領域に属することがあります。" : "Six entry points, assigned from each work's content (abstract and full text). A work may belong to several areas."}>
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <li key={a.id} className="bg-background p-6">
              <h3 className="serif text-xl leading-snug"><Link href={`${localePrefix(locale)}/research/areas/${a.id}`} className="text-foreground">{locale === "ja" ? a.titleJa : a.title}</Link></h3>
              <p className="mt-2 text-sm text-muted">{a.summary[locale === "ja" ? "ja" : "en"]}</p>
              <p className="mono mt-3 text-xs text-muted">{records.filter((r) => areasOf(r.id).includes(a.id)).length} {locale === "ja" ? "件" : "works"}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="programmes" title={locale === "ja" ? "研究プログラム" : "Research Programmes"} note={locale === "ja" ? "研究領域の背後にある9つの研究プログラム。件数は題名のキーワードによる索引です。" : "The nine research programmes behind the areas. Counts use title keywords as an index aid."}>
      <ol className="border-t border-border">
        {programmes.map((p, i) => {
          const n = records.filter((r) => r.programmes.includes(p.id)).length;
          return (
            <li key={p.id} className="grid gap-2 border-b border-border py-6 md:grid-cols-[3rem_1fr_10rem]">
              <span className="mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2 className="serif text-xl md:text-2xl"><Link href={`${localePrefix(locale)}/research/programmes/${p.id}`} className="text-foreground">{locale === "ja" ? p.titleJa : p.title}</Link></h2>
                {locale === "ja" && <p className="mt-0.5 text-xs text-muted" lang="en">{p.title}</p>}
                <p className="mt-2 max-w-[80ch] text-sm">{p.summary[locale === "ja" ? "ja" : "en"]}</p>
                <p className="mt-2 max-w-[80ch] text-xs text-muted" lang={en}>{p.scope.join(" · ")}</p>
              </div>
              <p className="mono text-xs text-muted md:text-right">{locale === "ja" ? `${n}件の論文` : `${n} publications`}</p>
            </li>
          );
        })}
      </ol>
      </Section>
      <Section
        id="cross-disciplinary"
        title={locale === "ja" ? "分野横断研究プログラム" : "Cross-Disciplinary Research Programmes"}
        note={locale === "ja" ? "複数の研究領域にまたがる独立した研究プログラム。上の9領域を置き換えるものではありません。" : "Independent programmes that run across several of the areas above. They do not replace those areas."}
      >
        <ul className="border-t border-border">
          {crossProgrammes.map((c) => (
            <li key={c.id} className="border-b border-border py-6">
              <h2 className="serif text-xl md:text-2xl"><Link href={`${localePrefix(locale)}/research/programmes/${c.id}`} className="text-foreground">{locale === "ja" ? c.titleJa : c.title}</Link></h2>
              {locale === "ja" && <p className="mt-0.5 text-xs text-muted" lang="en">{c.title}</p>}
              <p className="mt-1 text-sm text-muted" lang={en}>{c.subtitle}</p>
              <p className="mt-3 max-w-[80ch] text-sm" lang={en}>{c.description[0]}</p>
              <p className="mt-3 max-w-[80ch] font-medium" lang={en}>{c.proposition}</p>
              <p className="mt-2 text-xs text-muted">
                {locale === "ja" ? "関連する研究領域：" : "Runs across: "}
                {c.areas.map((a) => (locale === "ja" ? programmeById.get(a)!.titleJa : programmeById.get(a)!.title)).join(locale === "ja" ? "、" : "; ")}
              </p>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="fields" title={locale === "ja" ? "伝統的分野との接続" : "Connections to traditional fields"}>
        <dl className="space-y-1 text-sm">
          {traditionalFields.map((f) => (
            <div key={f.en}>
              <dt className="inline font-medium">{locale === "ja" ? f.ja : f.en}: </dt>
              <dd className="inline text-muted">{f.areas.map((a) => (locale === "ja" ? programmeById.get(a)!.titleJa : programmeById.get(a)!.title)).join(locale === "ja" ? "、" : "; ")}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="in-progress" title={locale === "ja" ? "進行中の研究" : "Research in Progress"} note={locale === "ja" ? "主要著作として名前が挙がっているが、公開記録が見つからない題名。記録が確認されるまで内容は掲載しません。" : "Titles named as priority works for which no public record was found. Nothing about them is published here until a record exists."}>
        <ul className="list-dash text-sm" lang={en}>
          {researchInProgress.map((w) => <li key={w.title}><span className="text-foreground">{w.title}</span> — <span className="text-muted">{w.note}</span></li>)}
        </ul>
      </Section>
      <Section id="earlier-areas" title={locale === "ja" ? "以前の研究区分（アーカイブ）" : "Earlier research areas (archive)"} note="The research areas from the first version of this site remain available with their recovered sources.">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {sections.map((s) => <li key={s.id}><Link href={`${localePrefix(locale)}/research/${s.id}`}>{s.title}</Link></li>)}
        </ul>
      </Section>
    </>
  );
}
