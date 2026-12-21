import Image from "next/image";
import { publicationImages } from "@/data/publication-images";
import Link from "next/link";
import { localeHref, localePrefix } from "@/lib/i18n/config";
import { ArrowLink, Section } from "@/components/ui";
import { BookItem, JsonLd, PubItem, PubLinks } from "@/components/catalog";
import { bookById, books, records, recordById, researchInProgress, selectedWorks } from "@/lib/catalog";
import { recentPublications } from "@/lib/recent";
import { featuredProgramme as fp } from "@/data/cross-programmes";
import { identity, programmes, roleSeparation, traditionalFields, programmeById } from "@/data/programmes";
import { xenoneuralStateLabel, xenoneuralStatus } from "@/data/xenoneural";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel } from "@/types/experiment";
import { site } from "@/lib/site";
import { DotField } from "@/components/visualization/DotField";
import { reviewBrand } from "@/data/review";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const meta = pageMetadata(locale, "", "P/A Institute — AI, Tech & Philosophy Lab", identity.description[0]);
  return { ...meta, title: { absolute: "P/A Institute — AI, Tech & Philosophy Lab" } };
}

const heading = {
  en: { programmes: "Research Areas", selected: "Selected Works", recent: "Recent Publications", books: "Books", systems: "Experimental Systems", progress: "Research in Progress", recentResearch: "Recent Research", featured: "Featured Research Programme", all: "All research programmes", allPubs: (n: number) => `All ${n} publications`, allBooks: (n: number) => `All ${n} books` },
  ja: { programmes: "研究領域", selected: "主要著作", recent: "最新の論文", books: "書籍", systems: "実験システム", progress: "進行中の研究", recentResearch: "最近の研究", featured: "注目の研究プログラム", all: "研究領域一覧", allPubs: (n: number) => `全${n}件の論文`, allBooks: (n: number) => `全${n}冊の書籍` },
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const h = ja ? heading.ja : heading.en;
  const l = (p: string) => localeHref(locale, p);
  const recent = await recentPublications(8);
  const en = ja ? "en" : undefined;

  const org = {
    "@context": "https://schema.org",
    "@type": "ResearchOrganization",
    name: identity.name,
    alternateName: "P/A",
    description: identity.description.join(" "),
    url: `${site.url}${localePrefix(locale)}`,
    logo: `${site.url}/images/pa-logo.png`,
    founder: {
      "@type": "Person",
      name: identity.person,
      jobTitle: identity.founderRole,
      sameAs: [site.orcid, site.philpapers, site.github],
      identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0003-0435-181X" },
    },
    sameAs: site.social.map((s) => s.url),
  };

  const byClass = experiments.reduce<Record<string, number>>((acc, e) => ((acc[e.evidenceClass] = (acc[e.evidenceClass] ?? 0) + 1), acc), {});

  return (
    <>
      <JsonLd data={org} />

      <section aria-label="Xenoscience" className="-mx-5 sm:-mx-6 lg:-mx-8">
        <video src="/video/xenoscience-reel.mp4" poster="/video/xenoscience-reel.jpg" autoPlay muted loop playsInline preload="auto" width={1280} height={738} className="block h-auto w-full" />
      </section>

      <section className="relative -mx-5 overflow-hidden border-b border-border px-5 pb-14 pt-14 sm:-mx-6 sm:px-6 md:pb-20 md:pt-24 lg:-mx-8 lg:px-8">
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] md:block">
          <div className="brackets absolute inset-8 lg:inset-12">
            <DotField />
          </div>
        </div>
        <div className="relative md:max-w-[58%]">
          <p className="eyebrow label-plus mb-6">{ja ? identity.themeJa : identity.theme}</p>
          <h1 className="display text-[48px] sm:text-[64px] lg:text-[96px]">P/A Institute</h1>
          <p className="display mt-4 text-[22px] text-blue md:text-[28px] lg:text-[34px]">{ja ? identity.taglineJa : identity.tagline}</p>
          <div className="brackets mt-8 h-40 md:hidden">
            <DotField />
          </div>
          <div className="prose-block mt-8 space-y-3">
            {(ja ? identity.descriptionJa : identity.description).map((p) => <p key={p}>{p}</p>)}
          </div>
          <p className="nav-mono caret mt-8 text-muted">
            {ja ? identity.founderRoleJa : identity.founderRole}: <Link href={l("/about")} lang="en">{identity.person}</Link>
          </p>
        </div>
      </section>

      <section aria-label={ja ? "ゼノサイエンスの図版" : "Xenoscience images"} className="mt-12">
        <p className="eyebrow label-plus mb-4">{ja ? "研究のイメージ" : "Research in images"}</p>
        <ul className="grid grid-cols-1 gap-x-1 gap-y-4 md:grid-cols-2">
          {Object.entries(publicationImages).flatMap(([id, ims]) => ims.filter((im) => !im.video).slice(0, 1).map((im) => ({ id, im }))).slice(0, 6).map(({ id, im }) => (
            <li key={im.src}>
              <Link href={l(`/publications/${id}`)} className="block text-foreground">
                <Image src={im.src} alt={im.alt} width={im.width} height={im.height} sizes="(min-width: 768px) 50vw, 100vw" className="block h-auto w-full" />
                <span className="mt-1 block text-xs leading-snug text-muted" lang="en">{recordById.get(id)?.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/publications")}>{ja ? "すべての論文" : "All publications"}</ArrowLink></p>
      </section>

      <section id="featured-programme" className="mt-12 border border-border bg-surface p-6 md:p-10">
        <p className="eyebrow label-plus mb-4">{h.featured}</p>
        <h2 className="display text-[28px] leading-tight md:text-[40px]">
          <Link href={l(`/research/programmes/${fp.id}`)} className="text-foreground">{ja ? fp.titleJa : fp.title}</Link>
        </h2>
        {ja && <p className="mt-1 text-sm text-muted" lang="en">{fp.title}</p>}
        <p className="mt-2 text-blue" lang={en}>{fp.subtitle}</p>
        <div className="prose-block mt-6 space-y-3" lang={en}>{fp.featured.map((t) => <p key={t}>{t}</p>)}</div>
        <p className="display mt-6 max-w-[40ch] text-[22px] leading-snug md:text-[26px]" lang={en}>{fp.proposition}</p>
        <p className="mt-6 text-sm"><ArrowLink href={l(`/research/programmes/${fp.id}`)}>{ja ? "研究プログラムの詳細" : "Read the programme"}</ArrowLink></p>
      </section>

      <Section id="programmes" title={h.programmes} note={ja ? "相互に関連する研究領域。閉じた哲学体系でも、段階的な発展の階層でもありません。" : "Interconnected programmes. They do not form a closed philosophical system or a developmental hierarchy."}>
        <ol className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {programmes.map((p, i) => {
            const n = records.filter((r) => r.programmes.includes(p.id)).length;
            return (
              <li key={p.id} className="brackets brackets-hover bg-background p-6">
                <p className="nav-mono text-blue">{String(i + 1).padStart(2, "0")} / {String(programmes.length).padStart(2, "0")}</p>
                <h3 className="display mt-3 text-[22px] leading-tight tracking-tight"><Link href={l(`/research/programmes/${p.id}`)} className="text-foreground">{ja ? p.titleJa : p.title}</Link></h3>
                {ja && <p className="mt-0.5 text-xs text-muted" lang="en">{p.title}</p>}
                <p className="mt-2 text-sm text-muted">{p.summary[ja ? "ja" : "en"]}</p>
                <p className="nav-mono mt-4 text-muted">{ja ? `${n}件の論文` : `${n} publications`}</p>
              </li>
            );
          })}
        </ol>
        <div className="mt-6 max-w-[80ch]">
          <h3 className="eyebrow mb-2">{ja ? "伝統的分野との接続" : "Connections to traditional fields"}</h3>
          <dl className="space-y-1 text-sm">
            {traditionalFields.map((f) => (
              <div key={f.en}>
                <dt className="inline font-medium">{ja ? f.ja : f.en}: </dt>
                <dd className="inline text-muted">{f.areas.map((a) => { const p = programmeById.get(a)!; return ja ? p.titleJa : p.title; }).join(ja ? "、" : "; ")}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section
        id="xenoneural"
        title={ja ? "ゼノ神経研究の位置づけ" : "Xenoneural Research: What It Is and Where It Stands"}
        note={
          ja
            ? "ゼノ神経研究は新しい独立体系ではなく、作動形状実在論・作動的ニヒリズム・異星センサー実在論・ゼノサイエンスを、神経生物物理学・SNN・ニューロモルフィック工学・異種物質基盤において実装し検証するものです。未実施の作業を実施済みとして示すことはありません。"
            : "Xenoneural research is not a new standalone system. It implements and tests Operational-Shape Realism, Operational Nihilism, Alien Sensor Realism and Xenoscience in neurobiophysics, spiking neural networks, neuromorphic engineering and heterogeneous substrates. Work that has not been carried out is never shown as done."
        }
      >
        <dl className="grid max-w-[90ch] gap-x-8 gap-y-4 md:grid-cols-2">
          {xenoneuralStatus.map((x) => (
            <div key={x.kind.en} className="border-t border-border pt-3">
              <dt className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{x.kind[ja ? "ja" : "en"]}</span>
                <span className={`nav-mono ${x.state === "done" ? "text-blue" : "text-muted"}`}>[ {xenoneuralStateLabel[x.state][ja ? "ja" : "en"]} ]</span>
              </dt>
              <dd className="mt-1 text-sm text-muted">
                {x.text[ja ? "ja" : "en"]}
                {x.sources.length > 0 && (
                  <span className="mt-1 block text-xs" lang="en">
                    {x.sources.map((id, i) => { const r = recordById.get(id); return r ? <span key={id}>{i > 0 ? " · " : ""}<Link href={l(`/publications/${id}`)}>{r.title}</Link></span> : null; })}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 max-w-[80ch] border-t border-border pt-4 text-sm">
          <h3 className="eyebrow mb-2">{ja ? "役割の区分" : "Division of roles"}</h3>
          <p>{roleSeparation.pa[ja ? "ja" : "en"]}</p>
          <p className="mt-1">{roleSeparation.fujieDenko[ja ? "ja" : "en"]}</p>
          <p className="mt-2 text-xs text-muted">{roleSeparation.note[ja ? "ja" : "en"]}</p>
        </div>
      </Section>

      <Section id="review" title={ja ? "研究審査と編集" : "Research Review and Editorial"}>
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]" lang="en">
          <div>
            <p className="display text-[26px] md:text-[34px]">{reviewBrand.tagline}</p>
            <p className="prose-block mt-4 text-muted">{reviewBrand.support}</p>
          </div>
          <ul className="space-y-3 self-end">
            <li><Link href={l("/review")} className="text-foreground">P/A Research Review</Link><span className="block text-sm text-muted">Independent evaluation of frontier research.</span></li>
            <li><Link href={l("/review/submit")} className="text-foreground">Submit Your Research</Link><span className="block text-sm text-muted">No affiliation, credentials, or DOI required.</span></li>
            <li><Link href={l("/editorial")} className="text-foreground">P/A Editorial</Link><span className="block text-sm text-muted">Review, critique, cite, and circulate.</span></li>
          </ul>
        </div>
      </Section>

      <Section id="selected" title={h.selected} note={ja ? "8つの研究体系の代表作（公開記録を確認した最新の完成版）。題名から各論文のページが開きます。公開記録のない題名は「進行中の研究」に分けています。" : "The representative work of each research system, in its latest completed and publicly verified version. Each title opens the work's own page; titles with no public record are listed separately under Research in Progress."}>
        <ol className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {selectedWorks.map((w) => {
            const pub = w.refs.find((x) => x.kind === "pub");
            const book = w.refs.find((x) => x.kind === "book");
            const r = pub ? recordById.get(pub.id) : undefined;
            const b = book ? bookById.get(book.id) : undefined;
            const href = b ? b.amazonUrl : r ? l(`/publications/${r.id}`) : null;
            return (
              <li key={w.title} className="border-b border-border py-4">
                {w.system && <p className="eyebrow mb-1">{w.system}</p>}
                <h3 className="serif text-lg leading-snug">
                  {href?.startsWith("http") ? <a href={href} rel="noopener noreferrer" className="text-foreground">{w.title}</a> : <Link href={href ?? l("/publications")} className="text-foreground">{w.title}</Link>}
                </h3>
                <p className="mono mt-1 text-xs text-muted">{r?.publicationDate ?? b?.date ?? b?.year ?? ""}</p>
                {r && <PubLinks r={r} locale={locale} />}
                {b && (
                  <p className="mono mt-1 text-xs">
                    <Link href={l(`/books/${b.id}`)}>{ja ? "書籍" : "Book"}</Link> · <a href={b.amazonUrl} rel="noopener noreferrer">Amazon</a>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </Section>

      <Section id="recent" title={h.recent} note={ja ? "各記録の公開日順。" : "Sorted by each record's own publication date."}>
        <ul>{recent.items.map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/publications")}>{h.allPubs(records.length)}</ArrowLink></p>
      </Section>

      <div className="grid gap-x-12 md:grid-cols-2">
        <Section id="books" title={h.books}>
          <ul>{books.slice(0, 4).map((b) => <BookItem key={b.id} b={b} locale={locale} />)}</ul>
          <p className="mt-4 text-sm"><ArrowLink href={l("/books")}>{h.allBooks(books.length)}</ArrowLink></p>
        </Section>
        <Section id="systems" title={h.systems}>
          <p className="text-sm text-muted">
            {ja
              ? `${experiments.length}件の実験記録を証拠の種類ごとに分類しています。否定的・条件付きの結果も記録に残しています。`
              : `${experiments.length} experiment records, each classified by kind of evidence. Negative and conditional results are kept with the records.`}
          </p>
          <ul className="mono mt-3 text-xs text-muted">
            {Object.entries(byClass).map(([k, n]) => <li key={k}>{evidenceClassLabel[k as keyof typeof evidenceClassLabel]} · {n}</li>)}
          </ul>
          <ul className="list-dash mt-4 text-sm" lang={en}>
            {experiments.slice(0, 4).map((e) => <li key={e.id}><Link href={l(`/experiments#${e.id}`)}>{e.title}</Link></li>)}
          </ul>
          <p className="mt-4 text-sm"><ArrowLink href={l("/systems")}>{h.systems}</ArrowLink></p>
        </Section>
      </div>

      <Section
        id="recent-research"
        title={h.recentResearch}
        note={ja ? "著者が完成を伝えた原稿。日付は原稿の完成日で、公開日ではありません。公開記録・PDF・DOIはまだないため、リンクはありません。" : "Manuscripts the author reports as completed. Dates are manuscript completion dates, not publication dates. No public record, PDF or DOI exists yet, so none is linked."}
      >
        <ul className="text-sm" lang={en}>
          {[...fp.manuscripts].sort((a, b) => b.completed.localeCompare(a.completed)).map((m) => (
            <li key={m.id} className="border-b border-border py-3">
              <p className="mono text-xs text-muted">Manuscript completed {m.completed} · not yet publicly available</p>
              <p className="serif mt-1 text-base text-foreground">{m.title}</p>
              {m.subtitle && <p className="text-muted">{m.subtitle}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l(`/research/programmes/${fp.id}#manuscripts`)}>{fp.title}</ArrowLink></p>
      </Section>

      <Section id="in-progress" title={h.progress} note={ja ? "主要著作として名前が挙がっているが、公開記録が見つからない題名。記録が確認されるまで内容は掲載しません。" : "Titles named as priority works for which no public record was found. Nothing about them is published here until a record exists."}>
        <ul className="list-dash text-sm" lang={en}>
          {researchInProgress.map((w) => <li key={w.title}><span className="text-foreground">{w.title}</span> — <span className="text-muted">{w.note}</span></li>)}
        </ul>
      </Section>
    </>
  );
}
