import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { fullTitle, records } from "@/lib/catalog";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

/** Every work as a plain HTML link, grouped by publication month (browse interface for crawlers and readers). */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications/by-date", locale === "ja" ? "出版物（公開日順）" : "Publications by date", `All ${records.length} works of P/A Institute by publication date.`);
}

export default async function ByDate({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const groups = new Map<string, typeof records>();
  for (const r of [...records].sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "") || a.title.localeCompare(b.title))) {
    const k = r.publicationDate?.slice(0, 7) ?? (ja ? "日付記録なし" : "Date not recorded");
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return (
    <>
      <PageHeader eyebrow={ja ? "出版物" : "Publications"} title={ja ? "公開日順の一覧" : "All works by date"}>
        <p className="mt-3 text-sm">{ja ? `${records.length}件。各記録ページへの通常のリンクです。` : `${records.length} works, each linked to its record page.`}</p>
      </PageHeader>
      {[...groups].map(([month, rs]) => (
        <Section key={month} id={`m-${month}`} title={month}>
          <ul className="space-y-1 text-sm" lang="en">
            {rs.map((r) => (
              <li key={r.id}>
                <span className="mono text-xs text-muted">{r.paid ?? ""} </span>
                <Link href={`${localePrefix(locale)}/publications/${r.id}`}>{fullTitle(r)}</Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
