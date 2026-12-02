import Link from "next/link";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { programmes } from "@/data/programmes";
import { sections } from "@/data/research/sections";
import { records } from "@/lib/catalog";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/research", "Research");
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
            <p>相互に関連する9つの研究領域。閉じた哲学体系でも、必須の発展段階でもありません。各領域のページでは、哲学的仮説・研究計画・シミュレーション・実装済みシステム・実証結果を区別して示します。</p>
          ) : (
            <p>
              Nine interconnected research programmes. They are not a closed philosophical system and not a mandatory developmental hierarchy. Each programme
              page separates philosophical hypotheses, research plans, simulations, implemented systems and empirical results.
            </p>
          )
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <ol className="mt-10 border-t border-border" lang={en}>
        {programmes.map((p, i) => {
          const n = records.filter((r) => r.programmes.includes(p.id)).length;
          return (
            <li key={p.id} className="grid gap-2 border-b border-border py-6 md:grid-cols-[3rem_1fr_10rem]">
              <span className="mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2 className="serif text-xl md:text-2xl"><Link href={`/${locale}/research/programmes/${p.id}`} className="text-foreground">{p.title}</Link></h2>
                <p className="mt-2 max-w-[80ch] text-sm text-muted">{p.scope.length ? p.scope.join(" · ") : "Scope statement not yet supplied."}</p>
              </div>
              <p className="mono text-xs text-muted md:text-right">{n} publications by title keyword</p>
            </li>
          );
        })}
      </ol>
      <Section id="earlier-areas" title={locale === "ja" ? "以前の研究区分（アーカイブ）" : "Earlier research areas (archive)"} note="The research areas from the first version of this site remain available with their recovered sources.">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {sections.map((s) => <li key={s.id}><Link href={`/${locale}/research/${s.id}`}>{s.title}</Link></li>)}
        </ul>
      </Section>
    </>
  );
}
