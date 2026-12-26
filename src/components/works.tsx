import type { RepresentativeWork } from "@/lib/representative";
import type { Locale } from "@/lib/i18n/config";

const mb = (b: number | null) => (b ? ` (${(b / 1048576).toFixed(1)} MB)` : "");

/** What is public of a work, in one line: edition, date, length, and files attached inside the PDF. */
export function editionLine(w: RepresentativeWork, ja = false): string {
  if (!w.edition && w.elsewhere) {
    const x = w.elsewhere;
    if (x.url) return ja ? `${x.label}で公開` : `Public on ${x.label}`;
    return [ja ? "リポジトリで本文公開" : "Public text in a repository", x.date, `DOI ${x.doi}`].join(" · ");
  }
  if (!w.edition) return w.amazon ? (ja ? "書籍として刊行" : "Published as a book") : ja ? "公開本文は未確認" : "No public text identified yet";
  const e = w.edition;
  return [
    e.label ? (ja ? `公開版 ${e.label}` : `Public edition ${e.label}`) : ja ? "公開版" : "Public edition",
    e.date,
    e.pages && (ja ? `${e.pages}ページ` : `${e.pages} pages`),
    e.embeddedFiles && (ja ? `添付ファイル${e.embeddedFiles}件をPDFに同梱` : `${e.embeddedFiles} files attached inside the PDF`),
  ].filter(Boolean).join(" · ");
}

/** Representative works: title, public edition, and direct links. No link is shown that does not exist. */
export function WorkList({ works, locale }: { works: RepresentativeWork[]; locale: Locale }) {
  const ja = locale === "ja";
  return (
    <ol className="border-t border-border">
      {works.map((w) => (
        <li key={w.id} id={`work-${w.id}`} className="grid scroll-mt-24 gap-x-8 gap-y-2 border-b border-border py-4 md:grid-cols-[2.5rem_1fr_17rem]">
          <span className="mono pt-1 text-xs text-muted" aria-hidden="true">{String(w.order).padStart(2, "0")}</span>
          <div>
            <h3 className="serif text-lg leading-snug" lang={ja ? "en" : undefined}>{w.title}</h3>
            {w.subtitle && <p className="text-sm text-muted" lang={ja ? "en" : undefined}>{w.subtitle}</p>}
            <p className="mono mt-1 text-xs text-muted">{editionLine(w, ja)}</p>
          </div>
          <p className="flex flex-wrap content-start gap-x-4 gap-y-1 text-sm md:justify-end md:text-right" aria-label={`${w.title}: links`}>
            {w.read && <a href={w.read.url} rel="noopener">{w.read.label}</a>}
            {w.download && <a href={w.download.url} rel="noopener">{w.download.label}{mb(w.download.bytes)}</a>}
            {w.epub && <a href={w.epub.url} rel="noopener">EPUB{mb(w.epub.bytes)}</a>}
            {!w.read && w.philarchive && <a href={w.philarchive.url} rel="noopener noreferrer">{`Full text on PhilArchive (${w.philarchive.format.toUpperCase()})`}</a>}
            {w.elsewhere?.url && <a href={w.elsewhere.url} rel="noopener noreferrer">{w.elsewhere.label}</a>}
            {w.philpapers && <a href={w.philpapers} rel="noopener noreferrer">PhilPapers{!w.philarchive && !w.read ? " (record)" : ""}</a>}
            {w.doi && <a href={`https://doi.org/${w.doi}`} rel="noopener noreferrer">DOI</a>}
            {w.amazon && <a href={w.amazon} rel="noopener noreferrer">{ja ? "書籍 (Amazon)" : "Book (Amazon)"}</a>}
            {w.page && <a href={w.page} rel="noopener">{ja ? "書誌" : "Record"}</a>}
          </p>
        </li>
      ))}
    </ol>
  );
}
