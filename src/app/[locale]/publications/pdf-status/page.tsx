import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import ledgerJson from "@/data/catalog/ledger.json";
import { OBJECT_STORE_ONLINE } from "@/lib/pdf-store";
import { philarchiveFullTextUrl, recordById } from "@/lib/catalog";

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
  const held = (summary.byStatus.pdf ?? 0) + (summary.byStatus["original-file"] ?? 0);
  // What can be opened right now: everything held while storage serves; otherwise site papers, homepage PDFs and PhilArchive full texts.
  const readableNow = (w: LedgerWork) => w.records.some((x) => { const r = recordById.get(x.id); return Boolean(r?.sitePaper || r?.homepagePdfs?.length || philarchiveFullTextUrl(x.id)); });
  const readable = OBJECT_STORE_ONLINE ? held : works.filter(readableNow).length;
  const href = (w: LedgerWork) => (w.records.length ? `${localePrefix(locale)}/publications/${w.records.at(-1)!.id}` : `https://www.platodesignlab.com/papers/${w.homepage[0]?.slug}`);
  return (
    <>
      <PageHeader eyebrow={ja ? "出版物" : "Publications"} title={ja ? "全文の公開状況" : "Full-text availability"}>
        <p className="mt-3 text-sm">
          {ja
            ? OBJECT_STORE_ONLINE ? `全${summary.works}作品のうち${readable}作品は、PDFまたは原本ファイルを本サイトで読めます。` : `全${summary.works}作品のうち、現在本文を読めるのは${readable}作品です（本サイト・個人ホームページのPDF、またはPhilArchive）。ファイルを保存済みの作品は${held}作品です。`
            : OBJECT_STORE_ONLINE ? `${readable} of ${summary.works} works can be read here, as PDF or as the original deposited file.` : `${readable} of ${summary.works} works can be read now (PDF on this site or the author's homepage, or full text on PhilArchive). Files are held for ${held} works.`}
        </p>
        {!OBJECT_STORE_ONLINE && (
          <p className="mt-3 text-sm">
            {ja
              ? "現在、本サイトのファイル保存領域が停止しているため、保存済みのPDF・原本ファイルの多くを表示していません。本サイトに直接置いた論文PDFと著者の個人ホームページで公開中のPDFは閲覧できます。PhilArchiveで本文が公開されている作品は各ページからPhilArchiveへリンクしています。保存データは削除していません。"
              : "File storage for this site is currently suspended, so most stored PDFs and original files are not shown. Papers published directly on this site and PDFs on the author's homepage can still be read; works whose full text is on PhilArchive link there from their pages. No stored file has been deleted."}
          </p>
        )}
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
