import Link from "next/link";
import { localeHref, localePrefix } from "@/lib/i18n/config";
import { ArrowLink, Section } from "@/components/ui";
import { JsonLd, PubItem, PubLinks, WorkLink } from "@/components/catalog";
import { bookById, books, records, recordById, selectedWorks } from "@/lib/catalog";
import { recentPublications } from "@/lib/recent";
import { identity } from "@/data/programmes";
import { areas, areasOf } from "@/data/areas";
import { theories } from "@/data/theories";
import { STAGE, techSystems, apps } from "@/data/technology";
import { byDivision, currentWorks, series } from "@/lib/press";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

const TITLE = "P/A Institute — AI, Technology & Philosophy Lab";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const meta = pageMetadata(locale, "", TITLE, identity.description.join(" "));
  return { ...meta, title: { absolute: TITLE } };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const l = (p: string) => localeHref(locale, p);
  const recent = await recentPublications(8);
  const en = ja ? "en" : undefined;
  const t = (e: string, j: string) => (ja ? j : e);

  const org = {
    "@context": "https://schema.org",
    "@type": "ResearchOrganization",
    name: identity.name,
    alternateName: ["P/A", "P/A Institute — AI, Technology & Philosophy Lab"],
    description: identity.description.join(" "),
    url: `${site.url}${localePrefix(locale)}`,
    logo: `${site.url}/images/pa-logo.png`,
    knowsAbout: ["Artificial intelligence", "Autonomous science", "Technology", "Engineering", "Neurotechnology", "Philosophy", "Philosophy of science", "Scientific method", "Consciousness", "Political economy", "Computational research"],
    founder: {
      "@type": "Person",
      name: identity.person,
      jobTitle: identity.founderRole,
      sameAs: [site.orcid, site.philpapers, site.github],
      identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0003-0435-181X" },
    },
    sameAs: site.social.map((s) => s.url),
  };

  const areaCount = (id: string) => records.filter((r) => areasOf(r.id).includes(id as never)).length;
  const shownSystems = techSystems.filter((s) => s.stage !== "design").slice(0, 4);
  const shownApps = apps.filter((a) => ["xzs-viewer", "xzs-ios", "on14"].includes(a.id));

  return (
    <>
      <JsonLd data={org} />

      {/* 1–2. Name, what the lab studies, and a short description */}
      <section className="border-b border-border pb-12 pt-12 md:pb-16 md:pt-20">
        <h1 className="display text-[48px] sm:text-[64px] lg:text-[88px]">P/A Institute</h1>
        <p className="display mt-3 text-[24px] text-blue md:text-[32px]">{ja ? identity.taglineJa : identity.tagline}</p>
        <div className="prose-block mt-8 max-w-[68ch] space-y-3 text-lg">
          {(ja ? identity.descriptionJa : identity.description).map((p) => <p key={p}>{p}</p>)}
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label={t("Research areas", "研究領域")}>
          {areas.map((a) => <li key={a.id}><Link href={l(`/research/areas/${a.id}`)}>{ja ? a.titleJa : a.title}</Link></li>)}
        </ul>
        <p className="nav-mono mt-8 text-muted">
          {ja ? identity.founderRoleJa : identity.founderRole}: <Link href={l("/about")} lang="en">{identity.person}</Link>
        </p>
      </section>

      <figure className="mt-10">
        <video src="/video/xenoscience-reel.mp4" poster="/video/xenoscience-reel.jpg" aria-label={t("A desert research installation of frames and transparent tubes (concept image from the Xenoscience programme)", "フレームと透明な管からなる砂漠の研究施設（ゼノサイエンス研究のコンセプト画像）")} autoPlay muted loop playsInline preload="auto" width={1280} height={738} className="block h-auto w-full" />
        <figcaption className="mt-2 text-xs text-muted">{t("Concept video from the Xenoscience programme. Not footage of an existing facility.", "ゼノサイエンス研究のコンセプト映像。実在する施設の映像ではありません。")}</figcaption>
      </figure>

      {/* 3. Research areas */}
      <Section id="areas" title={t("Research Areas", "研究領域")} note={t("Six entry points. Many works belong to more than one area; each work's page shows its areas and how they were assigned.", "6つの入口。複数の領域にまたがる研究も多く、各論文のページに所属領域と分類の根拠を示しています。")}>
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <li key={a.id} className="bg-background p-6">
              <h3 className="serif text-xl leading-snug"><Link href={l(`/research/areas/${a.id}`)} className="text-foreground">{ja ? a.titleJa : a.title}</Link></h3>
              <p className="mt-2 text-sm text-muted">{a.summary[ja ? "ja" : "en"]}</p>
              <p className="nav-mono mt-3 text-muted">{t(`${areaCount(a.id)} works`, `${areaCount(a.id)}件`)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/research")}>{t("Research areas and programmes", "研究領域と研究プログラム")}</ArrowLink></p>
      </Section>

      {/* 4. Selected research */}
      <Section id="selected" title={t("Selected Research", "主要研究")} note={t("The representative work of each research system, in its latest completed and publicly verified version.", "各研究体系の代表作（公開記録を確認した最新の完成版）。")}>
        <ol className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {selectedWorks.map((w) => {
            const pub = w.refs.find((x) => x.kind === "pub");
            const book = w.refs.find((x) => x.kind === "book");
            const r = pub ? recordById.get(pub.id) : undefined;
            const b = book ? bookById.get(book.id) : undefined;
            const href = b ? l(`/books/${b.id}`) : l("/publications");
            return (
              <li key={w.title} className="border-b border-border py-4">
                {w.system && <p className="eyebrow mb-1">{w.system}</p>}
                <h3 className="serif text-lg leading-snug">{r ? <WorkLink id={r.id} locale={locale} className="text-foreground" details={false}>{w.title}</WorkLink> : <Link href={href} className="text-foreground">{w.title}</Link>}</h3>
                <p className="mono mt-1 text-xs text-muted">{r?.publicationDate ?? b?.date ?? b?.year ?? ""}</p>
                {r && <PubLinks r={r} locale={locale} />}
                {b && !r && <p className="mono mt-1 text-xs"><Link href={l(`/books/${b.id}`)}>{t("Book", "書籍")}</Link> · <a href={b.amazonUrl} rel="noopener noreferrer">Amazon</a></p>}
              </li>
            );
          })}
        </ol>
      </Section>

      {/* 5. Technology & engineering */}
      <Section id="technology" title={t("Technology & Engineering", "テクノロジーと工学")} note={t("What exists and runs, kept apart from what is designed but not built.", "実在し動作するものと、設計段階でまだ作られていないものを区別して示します。")}>
        <ul className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {shownSystems.map((s) => (
            <li key={s.id} className="border-b border-border py-4">
              <p className="nav-mono text-blue">{STAGE[s.stage][ja ? "ja" : "en"]}</p>
              <h3 className="serif mt-1 text-lg leading-snug">{s.url ? <a href={s.url} rel="noopener noreferrer" className="text-foreground">{s.title}</a> : <Link href={l(`/technology#${s.id}`)} className="text-foreground">{s.title}</Link>}</h3>
              <p className="mt-1 text-sm text-muted">{s.summary}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-4 space-y-1 text-sm" lang={en}>
          {shownApps.map((a) => <li key={a.id}><a href={a.url!} rel="noopener noreferrer">{a.title}</a> <span className="text-muted">— {a.state}</span></li>)}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/technology")}>{t("All systems, apps and experiments", "システム・アプリ・実験の一覧")}</ArrowLink></p>
      </Section>

      {/* 6. Major theories */}
      <Section id="theories" title={t("Major Theories", "主要理論")} note={t("In order of first appearance in the catalogue.", "目録での初出順。")}>
        <ol className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {theories.filter((x) => x.works.length >= 3).slice(0, 10).map((x) => (
            <li key={x.id} className="flex gap-4 border-b border-border py-3">
              <span className="mono w-20 shrink-0 text-xs text-muted">{x.first?.publicationDate?.slice(0, 7) ?? "—"}</span>
              <span>
                <Link href={l(`/theories#${x.id}`)} className="serif text-lg text-foreground">{x.title}</Link>
                <span className="block text-xs text-muted">{x.works.length} {t("works", "件")}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm"><ArrowLink href={l("/theories")}>{t(`All ${theories.length} theories`, `全${theories.length}理論`)}</ArrowLink></p>
      </Section>

      {/* 7. Latest publications */}
      <Section id="recent" title={t("Latest Publications", "最新の論文")} note={t("Sorted by each record's own publication date.", "各記録の公開日順。")}>
        <ul>{recent.items.map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/publications")}>{t(`Search all ${records.length} publications`, `全${records.length}件の論文を検索`)}</ArrowLink></p>
      </Section>

      {/* 8. P/A Press */}
      <Section id="press" title="P/A Press" note={t("The institute's publishing division: it registers each work's current edition, keeps every past edition, and records internal audits. An internal audit is not peer review.", "研究所の出版部門。各著作の現行版を登録し、過去の版をすべて保存し、内部監査を記録します。内部監査は査読ではありません。")}>
        <dl className="mono grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
          {([
            [t("Current works", "現行の著作"), currentWorks.length, "/publications"],
            [t("Research monographs", "研究著作"), byDivision("monograph").length, "/monographs"],
            [t("Research papers", "研究論文"), byDivision("paper").length, "/papers"],
            [t("Technical publications", "技術文書"), byDivision("technical").length, "/technical"],
            [t("Theory lineages", "理論系列"), series.length, "/series"],
          ] as [string, number, string][]).map(([k, n, href]) => (
            <div key={href}>
              <dt className="text-muted"><Link href={l(`/press${href}`)}>{k}</Link></dt>
              <dd className="text-xl">{n}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm"><ArrowLink href={l("/press")}>P/A Press</ArrowLink> · <Link href={l("/books")}>{t(`Books (${books.length})`, `書籍（${books.length}冊）`)}</Link></p>
      </Section>

      {/* 9. About */}
      <Section id="about" title={t("About the Institute", "研究所について")}>
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
          <div className="prose-block text-sm">
            <p>
              {t(
                `P/A Institute is an independent research lab founded by ${identity.person}, researcher, developer and theorist. Its work is published on this site, with records on ORCID, PhilPapers and PhilArchive. Preprints and repository deposits listed here are not peer reviewed unless a record says otherwise.`,
                `P/A Instituteは、理論家・哲学的著者の${identity.person}が設立した独立研究所です。研究成果は本サイトで公開し、ORCID・PhilPapers・PhilArchiveにも記録しています。ここに掲載するプレプリントやリポジトリ登録は、記録に明記がない限り査読を経ていません。`,
              )}
            </p>
            <p className="mt-3"><ArrowLink href={l("/about")}>{t("About P/A Institute", "P/A Instituteについて")}</ArrowLink></p>
          </div>
          <ul className="space-y-2 text-sm">
            <li><Link href={l("/review")}>P/A Research Review</Link> <span className="text-muted">— {t("independent evaluation of frontier research", "先端研究の独立審査")}</span></li>
            <li><Link href={l("/review/submit")}>{t("Submit your research", "研究を投稿する")}</Link></li>
            <li><Link href={l("/editorial")}>P/A Editorial</Link></li>
            <li><Link href={l("/contact")}>{t("Contact", "連絡先")}</Link></li>
            <li><a href={site.orcid} rel="noopener noreferrer">ORCID ↗</a> · <a href={site.philpapers} rel="noopener noreferrer">PhilPapers ↗</a> · <a href={site.github} rel="noopener noreferrer">GitHub ↗</a></li>
          </ul>
        </div>
      </Section>
    </>
  );
}
