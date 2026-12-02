import Link from "next/link";
import { ArrowLink, Section } from "@/components/ui";
import { BookItem, JsonLd, PubItem, PubLinks } from "@/components/catalog";
import { bookById, books, primaryUrl, records, recordById, researchInProgress, selectedWorks } from "@/lib/catalog";
import { recentPublications } from "@/lib/recent";
import { identity, programmes } from "@/data/programmes";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel } from "@/types/experiment";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const meta = pageMetadata(locale, "", "P/A Institute — Independent Research in Philosophy, Science, and Technology", identity.description[0]);
  return { ...meta, title: { absolute: "P/A Institute — Independent Research in Philosophy, Science, and Technology" } };
}

const heading = {
  en: { programmes: "Research Programmes", selected: "Selected Works", recent: "Recent Publications", books: "Books", systems: "Experimental Systems", progress: "Research in Progress", all: "All research programmes", allPubs: (n: number) => `All ${n} publications`, allBooks: (n: number) => `All ${n} books` },
  ja: { programmes: "研究領域", selected: "主要著作", recent: "最新の論文", books: "書籍", systems: "実験システム", progress: "進行中の研究", all: "研究領域一覧", allPubs: (n: number) => `全${n}件の論文`, allBooks: (n: number) => `全${n}冊の書籍` },
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const h = ja ? heading.ja : heading.en;
  const l = (p: string) => `/${locale}${p}`;
  const recent = await recentPublications(8);
  const en = ja ? "en" : undefined;

  const org = {
    "@context": "https://schema.org",
    "@type": "ResearchOrganization",
    name: identity.name,
    alternateName: "P/A",
    description: identity.description.join(" "),
    url: `${site.url}/${locale}`,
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
      <figure className="mt-6 border border-border md:mt-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- single static plate; served as optimised WebP */}
        <img
          src="/images/hero-brain-plate.webp"
          width={2000}
          height={668}
          alt={ja ? "ヒトの脳の矢状断面を描いた銅版画風の図版。神経細胞の図と神経活動の波形が添えられている。" : "Engraved anatomical plate: a sagittal section of the human brain, with figures of neurons and a trace of neural activity."}
          className="block h-auto w-full"
          fetchPriority="high"
        />
      </figure>

      <section className="border-b border-border pb-10 pt-8 md:pb-12 md:pt-10">
        <p className="eyebrow mb-3">{ja ? identity.methodJa : identity.method}</p>
        <h1 className="serif text-[30px] leading-tight md:text-[36px]">P/A Institute</h1>
        <p className="serif mt-2 text-lg text-muted md:text-xl">{ja ? identity.taglineJa : identity.tagline}</p>
        <div className="prose-block mt-6 space-y-3">
          {(ja ? identity.descriptionJa : identity.description).map((p) => <p key={p}>{p}</p>)}
        </div>
        <p className="mt-6 text-sm text-muted">
          {ja ? identity.founderRoleJa : identity.founderRole}: <Link href={l("/about")} lang="en">{identity.person}</Link>
        </p>
      </section>

      <Section id="programmes" title={h.programmes} note={ja ? "相互に関連する研究領域。閉じた哲学体系でも、段階的な発展の階層でもありません。" : "Interconnected programmes. They do not form a closed philosophical system or a developmental hierarchy."}>
        <ol className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3" lang={en}>
          {programmes.map((p, i) => {
            const n = records.filter((r) => r.programmes.includes(p.id)).length;
            return (
              <li key={p.id} className="bg-background p-5">
                <p className="mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="serif mt-1 text-lg leading-snug"><Link href={l(`/research/programmes/${p.id}`)} className="text-foreground">{p.title}</Link></h3>
                <p className="mono mt-2 text-xs text-muted">{n} publications</p>
              </li>
            );
          })}
        </ol>
      </Section>

      <Section id="selected" title={h.selected} note={ja ? "公開記録が確認できた著作。題名から各論文のページが開きます。公開記録のない題名は「進行中の研究」に分けています。" : "Publicly verified works. Each title opens the work's own page; titles with no public record are listed separately under Research in Progress."}>
        <ol className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {selectedWorks.map((w) => {
            const pub = w.refs.find((x) => x.kind === "pub");
            const book = w.refs.find((x) => x.kind === "book");
            const r = pub ? recordById.get(pub.id) : undefined;
            const b = book ? bookById.get(book.id) : undefined;
            const href = r ? primaryUrl(r) ?? l(`/publications/${r.id}`) : b ? l(`/books/${b.id}`) : null;
            return (
              <li key={w.title} className="border-b border-border py-4">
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

      <Section id="recent" title={h.recent} note={ja ? `各記録の公開日順。${recent.live ? "Zenodoから毎日更新。" : "最新の取得に失敗したため、最後に検証したデータを表示しています。"}` : `Sorted by each record's own publication date. ${recent.live ? "Updated daily from Zenodo." : "Showing the last verified dataset; the live source was unavailable."}`}>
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

      <Section id="in-progress" title={h.progress} note={ja ? "主要著作として名前が挙がっているが、公開記録が見つからない題名。記録が確認されるまで内容は掲載しません。" : "Titles named as priority works for which no public record was found. Nothing about them is published here until a record exists."}>
        <ul className="list-dash text-sm" lang={en}>
          {researchInProgress.map((w) => <li key={w.title}><span className="text-foreground">{w.title}</span> — <span className="text-muted">{w.note}</span></li>)}
        </ul>
      </Section>
    </>
  );
}
