import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { PressNav, tr } from "@/components/press";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { editionsOf, pastEditions, pressRecords } from "@/lib/press";
import { fullTitle } from "@/lib/catalog";
import { versionPdfPath } from "@/lib/site-papers";
import linkCheck from "@/data/catalog/link-verification.json";
import availability from "@/data/press/file-availability.json";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/archive", "Archive — P/A Press", "Past editions, superseded versions and preserved records of P/A Press. Nothing published is overwritten.");
}

type Avail = { files: Record<string, { kind: string; id: string; sha256: string; bytes: number; stored: boolean; served: boolean; replaced?: boolean }>; checkedAt: string; maxAssetBytes: number };

export default async function Archive({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const L = localePrefix(locale);
  const superseded = pressRecords.flatMap((p) => (p.record.sitePaper?.versions.slice(0, -1) ?? []).map((v) => ({ p, v })));
  const removed = new Set(linkCheck.doi.depositRemoved as string[]);
  const a = availability as unknown as Avail;
  const heldNotServed = Object.entries(a.files).filter(([, f]) => f.stored && !f.served && !f.replaced);
  const notHeld = Object.values(a.files).filter((f) => !f.stored && !f.replaced);
  const notHeldByKind = notHeld.reduce<Record<string, number>>((m, f) => ({ ...m, [f.kind]: (m[f.kind] ?? 0) + 1 }), {});
  return (
    <>
      <PageHeader
        eyebrow="P/A Press"
        title={tr(locale, "Archive", "アーカイブ")}
        lead={tr(
          locale,
          "Data Immortalism: nothing published is overwritten or silently removed. Earlier editions keep their own permanent pages and files; withdrawn or lost files are recorded as such.",
          "データ不滅主義：公開したものは上書きも黙った削除もしません。旧版は固有の恒久ページとファイルを保持し、公開停止・消失したファイルはその事実を記録します。",
        )}
      >
        <PressNav locale={locale} current="/archive" />
      </PageHeader>

      <Section title={tr(locale, `Past editions (${pastEditions.length})`, `過去版（${pastEditions.length}）`)} note={tr(locale, "Catalogue records of a work for which a newer record of the same title exists. Each keeps its own page.", "同じ題名のより新しい記録がある著作の旧記録。各記録は固有のページを保持します。")}>
        <ul>
          {pastEditions.map((p) => {
            const newer = editionsOf(p.id).filter((e) => (e.publicationDate ?? "") > (p.record.publicationDate ?? ""));
            return (
              <li key={p.id} className="border-b border-border py-3 text-sm">
                <p className="mono text-xs text-muted">{p.record.paid} · {p.record.publicationDate ?? "—"}</p>
                <Link href={`${L}/publications/${p.id}`} lang="en">{fullTitle(p.record)}</Link>
                {newer[0] && (
                  <p className="text-xs text-muted">
                    {tr(locale, "Newer edition: ", "新しい版：")}
                    <Link href={`${L}/publications/${newer[0].id}`}>{newer[0].publicationDate ?? newer[0].id}</Link>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title={tr(locale, `Superseded versions of site papers (${superseded.length})`, `本サイト論文の旧版（${superseded.length}）`)}>
        {superseded.length ? (
          <ul className="text-sm">
            {superseded.map(({ p, v }) => (
              <li key={`${p.id}-${v.version}`} className="border-b border-border py-2">
                <Link href={`${L}/publications/${p.id}`}>{v.title}</Link> · <a href={versionPdfPath(p.id, v.version)}>PDF v{v.version}</a>
                <span className="mono block break-all text-xs text-muted">{v.publishedAt.slice(0, 10)} · SHA-256 {v.sha256}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{tr(locale, "No site paper has been revised yet. When one is, every earlier version stays published here.", "改訂された論文はまだありません。改訂時は旧版もすべてここに残ります。")}</p>
        )}
      </Section>

      <Section title={tr(locale, "Deposits removed by the repository", "リポジトリが削除した登録")} note={tr(locale, `The original repository has removed ${removed.size} deposits (checked ${linkCheck.checkedAt}). Their records, identifiers and DOI numbers are kept here, and the deposited files are published from this site wherever a checksum-verified copy is held.`, `元のリポジトリが${removed.size}件の登録を削除しました（${linkCheck.checkedAt}確認）。書誌・識別子・DOI番号は本サイトで保持し、チェックサム照合済みの複製を保有するファイルは本サイトから公開しています。`)}>
        <p className="text-sm">
          <Link href={`${L}/publications/pdf-status`}>{tr(locale, "Full-text availability of every work", "全作品の本文公開状況")}</Link>
        </p>
      </Section>

      <Section title={tr(locale, "Files held but not served online", "保存済み・非公開のファイル")} note={tr(locale, `Checked ${a.checkedAt.slice(0, 10)}. Held in the P/A Press store with a verified SHA-256, but larger than the web host serves (${a.maxAssetBytes / 1048576} MB).`, `${a.checkedAt.slice(0, 10)}確認。P/A Pressの保存領域にSHA-256照合済みで保存していますが、ウェブ配信の上限（${a.maxAssetBytes / 1048576}MB）を超えています。`)}>
        <ul className="text-sm">
          {heldNotServed.map(([path, f]) => (
            <li key={path} className="border-b border-border py-2">
              <Link href={`${L}/publications/${f.id}`}>{path.split("/").at(-1)}</Link> <span className="mono text-xs text-muted">· {(f.bytes / 1048576).toFixed(1)} MB</span>
              <span className="mono block break-all text-xs text-muted">SHA-256 {f.sha256}</span>
            </li>
          ))}
        </ul>
        {notHeld.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            {tr(locale, "Not held anywhere searched: ", "調査した保存先のいずれにもないもの：")}
            {Object.entries(notHeldByKind).map(([k, n]) => `${k} ${n}`).join(", ")}.{" "}
            {notHeldByKind.rendering ? tr(locale, "Reading PDFs laid out from DOCX/TXT originals were kept only in the former object store; the originals themselves are held and published.", "DOCX・TXT原本から組版した閲覧用PDFは旧オブジェクトストレージにのみ保存されていました。原本ファイル自体は保存・公開しています。") : ""}
          </p>
        )}
      </Section>

      <Section title={tr(locale, "Catalogue exports", "出版目録のエクスポート")}>
        <ul className="list-dash text-sm">
          <li><a href="/export/works.json">/export/works.json</a> — {tr(locale, "every work with identifiers, versions and checksums", "全著作の識別子・版・チェックサム")}</li>
          <li><a href="/export/site-feed.json">/export/site-feed.json</a> — {tr(locale, "the feed other sites build from", "他サイトが参照するフィード")}</li>
          <li><a href="/research-data.json">/research-data.json</a> — {tr(locale, "research records", "研究記録")}</li>
          <li><a href="/feed.xml">/feed.xml</a> — RSS</li>
        </ul>
        <p className="mt-3 text-sm text-muted">{tr(locale, "A complete bundle (all metadata, PDFs, original files and a SHA-256 manifest) is written off-site and can rebuild this site on another host; see the Editorial Policy.", "全書誌・PDF・原本ファイル・SHA-256一覧を含む完全な束をサイト外に書き出し、別のホスティング環境で本サイトを再構築できます（出版方針を参照）。")}</p>
      </Section>
    </>
  );
}
