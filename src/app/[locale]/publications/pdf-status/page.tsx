import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { records } from "@/lib/catalog";
import { locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import unrecovered from "@/data/catalog/pdf-unrecovered.json";

/** Which works have their PDF on this site, and why the others do not. */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications/pdf-status", locale === "ja" ? "PDFの公開状況" : "PDF availability", "Which P/A Institute works have a PDF on this site, and why the others do not.");
}

const REASON: Record<string, { en: string; ja: string }> = {
  "docx-only": { en: "Deposited as DOCX only", ja: "DOCXのみ登録" },
  withdrawn: { en: "Deposited files no longer served (HTTP 410)", ja: "登録ファイルが提供終了（HTTP 410）" },
  "other-format": { en: "Deposited in another format only", ja: "PDF以外の形式のみ" },
  "no-file": { en: "No file found", ja: "ファイルなし" },
  held: { en: "PDF found, held for the author's decision", ja: "PDFあり・著者判断待ち" },
};

export default async function PdfStatus({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const works = unrecovered.works as { id: string; paid: string | null; title: string; reason: string; note: string }[];
  const withPdf = records.length - works.length;
  const groups = Object.keys(REASON).map((k) => [k, works.filter((w) => w.reason === k)] as const).filter(([, ws]) => ws.length);
  return (
    <>
      <PageHeader eyebrow={ja ? "出版物" : "Publications"} title={ja ? "PDFの公開状況" : "PDF availability"}>
        <p className="mt-3 text-sm">
          {ja
            ? `全${records.length}件のうち${withPdf}件はPDFを本サイトで公開しています。残る${works.length}件はPDFを回収できていません（${unrecovered.checkedAt}時点）。`
            : `${withPdf} of ${records.length} works have their PDF on this site. For the other ${works.length}, no PDF has been recovered (as of ${unrecovered.checkedAt}).`}
        </p>
        <p className="mt-2 text-sm text-muted">{ja ? "調査範囲：" : "Searched: "}{unrecovered.searched.join("; ")}.</p>
      </PageHeader>
      {groups.map(([k, ws]) => (
        <Section key={k} id={k} title={`${REASON[k][ja ? "ja" : "en"]} (${ws.length})`} note={ws[0].note}>
          <ul className="space-y-1 text-sm" lang="en">
            {ws.map((w) => (
              <li key={w.id}>
                <span className="mono text-xs text-muted">{w.paid ?? ""} </span>
                <Link href={`/${locale}/publications/${w.id}`}>{w.title}</Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
