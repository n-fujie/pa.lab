# DOIなしで論文を公開する（www.painstitute.io）

1. `meta.json` を用意する（推測で埋めない。欠けていればスクリプトが止まる）:
   ```json
   { "title": "…", "subtitle": null, "authors": ["Naoto Fujie"], "abstract": "…",
     "keywords": ["…"], "license": "CC BY 4.0", "publicationDate": "2026-12-04" }
   ```
2. `node scripts/papers.mjs add --pdf 論文.pdf --meta meta.json`
   → PAIDが付き、`/en/publications/paid-YYYY-NNNNNN` で公開（DOI: 未登録、プレプリント・未査読と表示）。
3. 改訂版: `node scripts/papers.mjs version <id> --pdf v2.pdf [--meta meta.json] --note "変更点"`（旧版のPDFと書誌情報は残る）。
4. DOI（Crossref承認後）:
   - 登録申請したら `node scripts/papers.mjs doi <id> --pending 10.xxxx/yyyy` → 「登録待ち」。DOIとしては表示されない。
   - `node scripts/papers.mjs doi <id> --registered` → doi.org がこのページへ転送されることを確認できた時だけ「登録済み」になり、DOI・citation_doi が表示される。URLは変わらない。
   - 失敗したら `--failed`（同じDOIで再申請。別のDOIは付けられない）。
   - ZenodoなどですでにあるDOIや、他の論文のDOIは付けられない。
5. `git add src/data/catalog/site-papers.json public/papers && git commit && git push` で本番に反映。

カード（1200×630）は自動生成。差し替えは `public/cards/publications/<id>.png` を置いて `src/data/card-overrides.json` に登録。

## 識別子・版・保存（2026-12-04 追加）

- **PAID**: 全作品に1つ（`src/data/catalog/paid-registry.json` と `site-papers.json`）。P/A Archiveで付いた番号（〜000724）はそのまま。以降は一つの連番で、再利用・付け替えはしない。新しくカタログに入った作品には `node scripts/papers.mjs assign-paids`。
- **恒久リンク**: `/paid/2026-002001` → 論文ページへ転送。論文ページURL `/en/publications/<id>` は版やDOIの追加で変わらない。
- **版**: 全版のPDFを `/en/publications/<id>/v<n>.pdf`（= `/papers/<id>/v<n>.pdf`）で保持。ページで「最新版」「旧版（保存）」を区別し、SHA-256を表示。
- **重複防止**: Zenodo等で既に公開・DOI付与済みの題名は `add` も `doi --pending` も拒否。
- **引用**: ページに推奨引用形式。`/cite/<id>?format=bibtex|ris|csl|text`。
- **一括エクスポート**: 公開JSON `/export/works.json`。PDFを含む完全な束は `node scripts/export.mjs export --out <保存先>`（既定 `../pa-backups`）。`verify <束>` で検査、`restore <束> --into <チェックアウト>` で復元。
- **Google Scholar**: citation_pdf_url はページと同じディレクトリ（`/en/publications/<id>/v<n>.pdf`）。PDFは1ファイル5MB以下が条件。

## 日々の追加（iPhone / PC 共通）

1. GitHub の pa.lab リポジトリで `inbox/` を開き、「Add file → Upload files」で新しいフォルダ（例 `inbox/2026-12-05-title/`）に PDF・DOCX（任意）・`meta.txt` を入れてコミット。書式は `inbox/README.md`。
2. Actions「Ingest papers」が自動で：重複検出（同一PDFのハッシュ）→ 同題なら新版判定（古い版は拒否）→ PAID 付与 → PDF 配置 → Crossref 待ち行列（`src/data/catalog/crossref-queue.json`）へ登録 → テスト → main にコミット。
3. main へのコミットで Vercel が本番デプロイ。論文ページ・一覧・公開日順・カード・sitemap はビルド時に自動生成。
4. PC からは `node scripts/papers.mjs ingest inbox/<folder>` でも同じ。

Actions に `BLOB_READ_WRITE_TOKEN` シークレットを設定すると、新しい PDF はオブジェクトストレージにも自動で複製されます（未設定なら git とバックアップのみ。後から `papers.mjs mirror` で複製）。

## PDF の保存先

- `src/data/catalog/pdf-store.json`：全 PDF の保存先・SHA-256。旧リポジトリ登録分（回収 101 ファイル）は Vercel Blob に保存し、`/<locale>/publications/<id>/<file>.pdf` から配信。
- 自サイト論文は git（public/papers）と Blob の二重保存。
- ストレージ移行：オブジェクトを同じ blobPath で新しい保存先へコピーし、`baseUrl` を変えるだけ。ページと PDF の URL は変わりません。
- 回収できなかった論文：`src/data/catalog/pdf-unrecovered.json`、公開ページ `/en/publications/pdf-status`。

## バックアップ

`node scripts/export.mjs export` → `../pa-backups/pa-export-<時刻>/`（全書誌・全 PDF・DOCX・SHA-256 一覧）。Blob 上の PDF は `../pa-backups/pdf-mirror/` にも保持。`verify`・`restore` は上記の通り。

## P/A Press（2026-12-18 追加）

出版部門 P/A Press（`/press`）。研究成果一覧と出版目録は同じカタログ（`src/data/catalog/*`）から生成するため、二重管理はありません。出版社として管理する情報だけを `src/data/press/` に置きます。

- `press.json`：理論系列（成立日は著者が典拠とともに記録した場合のみ。出版日からは推定しない）・技術文書の分類規則・著者による分類指定・EPUB（存在する場合のみ）
- `audits.json`：内部監査の記録。監査したファイルのSHA-256に結び付けている。査読ではない
- `file-availability.json`：保存・配信状況（`scripts/press-store.mjs` が生成）
- `registrations.json`：外部サービスへの登録。相手先の記録ページで確認できたものだけを記録する

出版手順：PDF投入 → メタデータ抽出 → 既存著作との照合 → 監査 → プレビュー → 公開承認 → 反映 → デプロイ（明示承認後）→ 公開後検証 → アーカイブ

```
node scripts/press.mjs init
node scripts/press.mjs intake [file.pdf] [--updates <id>]
node scripts/press.mjs status
node scripts/press.mjs set <job> <field> "<value>"
node scripts/press.mjs audit <job> --comprehensive pass:… … --decision approved --by "…"
node scripts/press.mjs preview <job>
node scripts/press.mjs approve <job> --by "…"
node scripts/press.mjs publish <job>
node scripts/press.mjs deploy --user-approved
node scripts/press.mjs verify <job>
node scripts/press.mjs archive <job>
node scripts/press.mjs packet <id>
node scripts/press.mjs registered <id> <service> <url>
```

Claude Code の手順は `.claude/skills/pa-press/SKILL.md` を参照。

### 保存（データ不滅主義）

- PDFの配信元はサイト自身の静的アセット（Cloudflare）。旧 Vercel Blob は使わない。
- `~/PA-Press/store`：全ファイルのSHA-256照合済み複製（`press-store.mjs sync|verify|status`）。
- `../pa-backups/pa-export-*`：書誌・全PDF・原本ファイル・P/A Pressデータ・MANIFEST.sha256。ネットワークを使わず保存領域から作成する。どこにも複製がないファイルは `MISSING.json` に記録する。
- 復元：`export.mjs restore <束> --into <チェックアウト> --store <保存領域>` → `build` → `static-pages.mjs` → 任意のホスティングへ。
- 25MB超のファイル（Cloudflare静的アセットの上限超過）は保存はするが配信しない。`/press/archive` に記載。
- デプロイは必ず `build → scripts/static-pages.mjs → deploy`（`npm run cf:deploy` は使わない）。
