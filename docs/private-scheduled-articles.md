# 非公開原稿を使った予約公開

## 継続運用

定時ワークフローはGCSから原稿を取得し、毎日00:00 UTC（日本時間09:00）に処理します。

1. `article.md`と`metadata.md`がそろった`seo-xxx/`だけを検出
2. GCS上の`_schedule.json`にない記事を番号順に抽出
3. 既存予約の末尾から、日本時間の09:00枠へ1日2本まで決定的に割り当て
4. 公開日時を迎えた記事だけを`content/column/`へコピー
5. ビルドしてGitHub Pagesへデプロイ

日付の繰り上げは日付成分をUTCで計算し、JSTのカレンダー日付を直接1日進めます。新しいRunnerでもGCS上の同じ原稿と既存予定から同じ公開日時を再現できます。通常の`main`デプロイも同じ取得・判定を行います。

GCSには記事IDごとのフォルダーを置くだけで、予定表はActionsが実行環境内で生成します。

```
gs://mm-nc-2051-talentkeeper-drafts/seo-042/article.md
gs://mm-nc-2051-talentkeeper-drafts/seo-042/metadata.md
```

不完全なフォルダーは予約対象になりません。既存の`_schedule.json`は優先され、ない場合はseo-024〜seo-041の固定予定を初期状態として扱います。

GCSへの実接続、原稿アップロード、Secret登録、マージは未実施です。
