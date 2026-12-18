import { PageHeader, Section } from "@/components/ui";
import { PressNav, tr } from "@/components/press";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { AUDIT_CHECKS } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/editorial-policy", "Editorial Policy — P/A Press", "Publication process, audit criteria, versioning, licensing and preservation rules of P/A Press.");
}

const STEPS: [string, string][] = [
  ["PDF intake", "PDF投入"],
  ["Metadata extraction", "メタデータ抽出"],
  ["Matching against existing works", "既存著作との照合"],
  ["Audit review", "監査結果の確認"],
  ["Preview", "プレビュー"],
  ["Approval to publish", "公開承認"],
  ["Deployment", "デプロイ"],
  ["Post-publication verification", "公開後検証"],
  ["Archival", "アーカイブ保存"],
];

export default async function EditorialPolicy({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader eyebrow="P/A Press" title={tr(locale, "Editorial Policy", "出版方針")}>
        <PressNav locale={locale} current="/editorial-policy" />
      </PageHeader>

      <Section title={tr(locale, "The version of record", "正規出版版")}>
        <ul className="list-dash max-w-[72ch] space-y-1 text-sm">
          <li>{tr(locale, "The PDF of the text is the version of record. ISBN, EPUB and a cover image are not required; an EPUB is listed only when one exists.", "本文PDFを正規出版版とします。ISBN・EPUB・表紙画像は必須ではなく、EPUBは存在する場合のみ掲載します。")}</li>
          <li>{tr(locale, "Each work has one permanent page (/publications/<id>) and a permanent identifier (PAID). Neither changes when a version or a DOI is added.", "各著作は恒久ページ（/publications/<id>）と恒久識別子（PAID）を1つ持ち、版やDOIの追加で変わりません。")}</li>
          <li>{tr(locale, "Every version is kept with its own PDF and SHA-256. A newer version never replaces the file of an earlier one.", "各版を固有のPDFとSHA-256とともに保存し、新版が旧版のファイルを置き換えることはありません。")}</li>
          <li>{tr(locale, "Title, abstract and keywords are taken from the work itself. Information that cannot be found in the work or its records is left blank, never supplied by guesswork.", "題名・要旨・キーワードは著作本文から取得し、本文や記録から得られない情報は空欄のままとし、推測で補いません。")}</li>
          <li>{tr(locale, "Works are labelled as preprints and not peer reviewed unless an independent review is recorded. A DOI is shown only after it resolves to the work's page.", "独立した査読記録がない限り、プレプリント・未査読と表示します。DOIは著作ページへの解決を確認した後にのみ表示します。")}</li>
        </ul>
      </Section>

      <Section title={tr(locale, "Publication process", "出版手順")}>
        <ol className="max-w-[72ch] list-decimal space-y-1 pl-5 text-sm">
          {STEPS.map(([en, ja]) => <li key={en}>{tr(locale, en, ja)}</li>)}
        </ol>
        <p className="mt-3 max-w-[72ch] text-sm text-muted">{tr(locale, "A work is published only after its audit is recorded and approved for the exact file to be published: the approval is bound to the file's SHA-256, so a changed or unapproved file cannot be published by mistake.", "監査が記録され、公開するファイルそのものについて承認された著作だけを公開します。承認はファイルのSHA-256に結び付けられるため、変更されたファイルや未承認のファイルを誤って公開することはできません。")}</p>
      </Section>

      <Section title={tr(locale, "Publication audit", "出版監査")} note={tr(locale, "Internal checks by P/A Press. They are recorded with the SHA-256 of the audited file. They are not peer review.", "P/A Pressによる内部確認。監査対象ファイルのSHA-256とともに記録します。査読ではありません。")}>
        <ul className="list-dash max-w-[72ch] space-y-1 text-sm">
          {AUDIT_CHECKS.map((c) => <li key={c.id}>{tr(locale, c.en, c.ja)}</li>)}
          <li>{tr(locale, "Publication decision: approved, held or rejected", "公開判定：承認・保留・却下")}</li>
        </ul>
        <p className="mt-3 max-w-[72ch] text-sm text-muted">{tr(locale, "Method-specific checks — the RAW cut rate, the limits of verification and propositions left open — are recorded where the method of the work calls for them.", "RAW切断率・検証上の限界・未確定命題は、各研究の方法論に応じて確認し記録します。")}</p>
      </Section>

      <Section title={tr(locale, "Licensing and rights", "著作権・利用許諾")}>
        <p className="max-w-[72ch] text-sm">{tr(locale, "Copyright stays with the authors. Works are published open access under the licence stated on each page (usually CC BY 4.0). Material by others is used only with a basis recorded in the third-party rights audit; attribution alone is not treated as permission.", "著作権は著者に帰属します。各ページに記載のライセンス（通常CC BY 4.0）でオープンアクセス公開します。他者の素材は第三者著作権監査に利用根拠を記録したものに限り使用し、出典表示のみを許諾とはみなしません。")}</p>
      </Section>

      <Section title={tr(locale, "Data Immortalism", "データ不滅主義")}>
        <ul className="list-dash max-w-[72ch] space-y-1 text-sm">
          <li>{tr(locale, "No version is overwritten; each has a permanent identifier and URL.", "過去版を上書きせず、各版に恒久的な識別子とURLを付けます。")}</li>
          <li>{tr(locale, "Every file is verified by SHA-256 before it is stored, served or restored.", "すべてのファイルを保存・配信・復元の前にSHA-256で検証します。")}</li>
          <li>{tr(locale, "Files are kept in several independent places: the Institute's own web host, a local press store, off-site export bundles, and the source repository for site papers.", "ファイルを複数の独立した保存先（研究所のウェブ配信、ローカルの出版保存領域、サイト外のエクスポート束、論文のソースリポジトリ）に保持します。")}</li>
          <li>{tr(locale, "The catalogue is exported in open formats, and the whole site can be rebuilt from an export bundle on another host. Large files and the website are deployed separately where needed.", "出版目録をオープンな形式で書き出し、エクスポート束から別のホスティング環境でサイト全体を再構築できます。必要に応じて大容量ファイルの配信とウェブサイトのデプロイを分離します。")}</li>
          <li>{tr(locale, "When a file is withdrawn or lost, its record stays and the fact is stated.", "公開停止・消失したファイルも記録を残し、その事実を明記します。")}</li>
        </ul>
      </Section>

      <Section title={tr(locale, "Indexing and external registration", "学術検索・外部登録")}>
        <p className="max-w-[72ch] text-sm">{tr(locale, "Each page carries citation metadata for scholarly search engines, structured data and citation formats (BibTeX, RIS, CSL JSON). Registration with PhilPapers, PhilArchive, ORCID and other services is recorded only after it has been confirmed on the service itself.", "各ページに学術検索向けの引用メタデータ・構造化データ・引用形式（BibTeX・RIS・CSL JSON）を付けます。PhilPapers・PhilArchive・ORCID等への登録は、各サービス上で確認できた場合にのみ記録します。")}</p>
      </Section>
    </>
  );
}
