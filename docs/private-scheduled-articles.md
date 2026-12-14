# 非公開原稿を使った予約公開

## 継続運用

定時ワークフローはGCSから原稿を取得し、毎日00:00 UTC（日本時間09:00）に処理します。

1. `article.md`と`metadata.md`がそろった`seo-xxx/`だけを検出
2. GCS上の`_schedule.json`にない記事を番号順に抽出
3. 既存予約の空き枠へ、09:00 JST・1日2本まで割り当て
4. 公開日時を迎えた記事だけを`content/column/`へコピー
5. ビルドしてGitHub Pagesへデプロイ

既存予約と公開済み記事は維持され、同じGCS内容で再実行しても予定表は変わりません。公開前記事は一覧・サイトマップ・直接URLに出力されません。通常の`main`デプロイも同じGCS取得・公開判定を行います。

## GCS登録

GCSには記事IDごとのフォルダーを置くだけで、予定表はActionsが生成します。

```
gs://mm-nc-2051-talentkeeper-drafts/seo-042/article.md
gs://mm-nc-2051-talentkeeper-drafts/seo-042/metadata.md
```

不完全なフォルダーは予約対象になりません。`_schedule.json`がある場合は既存予約として優先され、ない場合は今回の固定予定（seo-024〜seo-041）を初期予定として扱います。

GCSへの実接続、原稿アップロード、Secret登録、マージは未実施です。
