# 非公開原稿を使った予約公開

## 継続運用

`.github/workflows/scheduled-articles.yml` はGCSから原稿と`_schedule.json`を取得し、毎日00:00 UTC（日本時間09:00）に公開日時を迎えた記事だけを生成します。`.github/workflows/deploy.yml`も同じ取得・判定を行い、通常デプロイで既存記事と公開済み記事を維持します。

## 次回原稿の追加

既存のGCS原稿をローカルへ取得したステージを`--base-dir`に指定すると、既存の18本と予定表を保持したまま次回分を追加できます。

```bash
npm run prepare:scheduled -- --source-dir .local-drafts --base-dir .scheduled-current --output-dir .scheduled-next --start-date 2026-12-23 --from seo-042 --to seo-043
```

生成された`_schedule.json`で既存予定が維持され、新規記事が追加されたことを確認してからGCSへ登録します。アップロードには`--confirm-upload`が必要です。

```bash
npm run upload:scheduled -- --staging-dir .scheduled-next --gcs-uri gs://mm-nc-2051-talentkeeper-drafts --confirm-upload
```

GCSへの実接続、原稿アップロード、Secret登録、マージは未実施です.
