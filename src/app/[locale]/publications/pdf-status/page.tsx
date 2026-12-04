import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import ledgerJson from "@/data/catalog/ledger.json";

/** Full-text availability of every work, from the recovery ledger (scripts/ledger.mjs). */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications/pdf-status", locale === "ja" ? "全文の公開状況" : "Full-text availability", "Which works of P/A Institute can be read here as PDF or as the original deposited file, and which are currently unavailable.");
}

type LedgerWork = { id: string; title: string; subtitle: string | null; status: string; records: { id: string }[]; homepage: { slug: string }[] };
const ledger = ledgerJson as unknown as { summary: { works: number; byStatus: Record<string, number>; searched: string[] }; works: LedgerWork[] };

const STATUS: [string, { en: string; ja: string; noteEn: string; noteJa: string; list: boolean }][] = [
  ["pdf", { en: "PDF on this site", ja: "PDFを公開", noteEn: "The PDF as deposited or published, checked by checksum.", noteJa: "登録・公開時のPDF（チェックサム照合済み）。", list: false }],
  ["original-file", { en: "Original file (DOCX / TXT) on this site", ja: "原本ファイル（DOCX・TXT）を公開", noteEn: "The work was deposited as DOCX or TXT, not as PDF. That file is published unchanged, together with a PDF of its text laid out for reading (content unchanged).", noteJa: "PDFではなくDOCX・TXTで登録された作品。そのファイルを無変換で公開し、本文をそのまま組版した閲覧用PDFも併せて公開しています。", list: true }],
  ["held", { en: "PDF found, held for the author's decision", ja: "PDFあり・著者判断待ち", noteEn: "Book editions; possible conflict with the KDP edition.", noteJa: "書籍版。KDP版との関係を著者が判断するまで公開を保留しています。", list: true }],
  ["lost", { en: "Full Text Currently Unavailable — deposited files lost", ja: "Full Text Currently Unavailable（登録ファイル消失）", noteEn: "The repository no longer serves the deposited files and no copy was found in any searched location.", noteJa: "リポジトリが登録ファイルの提供を終了し、調査したどの保存場所にも同一ファイルがありませんでした。", list: true }],
  ["no-file-known", { en: "Full Text Currently Unavailable — no file known", ja: "Full Text Currently Unavailable（ファイル不明）", noteEn: "Known from the author's PhilPapers list or a record without files; no file was found.", noteJa: "著者のPhilPapers一覧またはファイルのない記録からのみ知られる作品です。ファイルは見つかっていません。", list: true }],
];

export default async function FullTextStatus({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const { summary, works } = ledger;
  const readable = (summary.byStatus.pdf ?? 0) + (summary.byStatus["original-file"] ?? 0);
  const href = (w: LedgerWork) => (w.records.length ? `/${locale}/publications/${w.records.at(-1)!.id}` : `https://www.platodesignlab.com/papers/${w.homepage[0]?.slug}`);
  return (
    <>
      <PageHeader eyebrow={ja ? "出版物" : "Publications"} title={ja ? "全文の公開状況" : "Full-text availability"}>
        <p className="mt-3 text-sm">
          {ja
            ? `全${summary.works}作品のうち${readable}作品は、PDFまたは原本ファイルを本サイトで読めます。`
            : `${readable} of ${summary.works} works can be read here, as PDF or as the original deposited file.`}
        </p>
        <p className="mt-2 text-sm text-muted">{ja ? "調査範囲：" : "Searched: "}{summary.searched.join("; ")}.</p>
      </PageHeader>
      {STATUS.map(([k, s]) => {
        const ws = works.filter((w) => w.status === k);
        if (!ws.length) return null;
        return (
          <Section key={k} id={k} title={`${ja ? s.ja : s.en} (${ws.length})`} note={ja ? s.noteJa : s.noteEn}>
            {s.list ? (
              <ul className="space-y-1 text-sm" lang="en">
                {ws.map((w) => (
                  <li key={w.id}>
                    <span className="mono text-xs text-muted">{w.id.startsWith("PAID:") ? `${w.id} ` : ""}</span>
                    <Link href={href(w)}>{w.subtitle ? `${w.title}: ${w.subtitle}` : w.title}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        );
      })}
    </>
  );
}
