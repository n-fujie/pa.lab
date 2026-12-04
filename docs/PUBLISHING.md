# DOIなしで論文を公開する（pa.platodesignlab.com）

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
