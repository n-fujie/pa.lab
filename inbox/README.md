# 論文の追加（inbox）

GitHub の画面（iPhone の Safari でも可）でこの `inbox/` に**フォルダを1つ**作り、次を入れてコミットすると、自動で取り込み → 本番公開されます。

- 論文の PDF（1つ）
- DOCX（任意・原稿として保存。公開はされません）
- `meta.txt`（書誌情報。下の形式）

```
Title: 論文タイトル
Subtitle: 副題（無ければ行ごと省略）
Authors: Naoto Fujie
Date: 2026-12-05
License: CC BY 4.0
Keywords: キーワード1; キーワード2

ここから要旨（何段落でも可）
```

既存論文の改訂版なら `Updates: paid-2026-002001` の行を加える（無くても同じ題名なら新版として扱う）。
同じ PDF の再投入・古い版の投入・既存 DOI 論文と同題の新規投入は拒否されます。
結果は GitHub の Actions タブ「Ingest papers」で確認できます。
