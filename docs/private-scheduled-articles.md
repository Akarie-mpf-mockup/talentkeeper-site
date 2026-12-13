# 非公開原稿を使った予約公開

## 動作

`.github/workflows/scheduled-articles.yml` は、非公開Google Cloud Storageバケットから原稿を一時取得し、公開日時を迎えた記事だけを `content/column/` にコピーしてから既存の `npm run build` とGitHub Pagesデプロイを実行します。毎日00:00 UTC（日本時間09:00）に実行し、2026-12-14〜12-22はseo-024〜seo-041を2本ずつ公開します。

`.github/workflows/deploy.yml` も同じGCS取得・公開判定を行うため、通常の `main` push でも、それまでに公開日時を迎えた記事と既存記事を含めて再ビルドできます。

原稿はGitHubリポジトリへ保存しません。未来の記事は `content/column/` にコピーされないため、一覧、サイトマップ、直接URLのいずれにも出力されません。既に同一内容が公開済みなら再コピーせず、内容が異なる場合はデプロイを停止します。

## 有効化に必要な設定

マージ後、`github-pages` Environmentに次を設定してください。

- Secret `GCP_WORKLOAD_IDENTITY_PROVIDER`: `projects/18173134733/locations/global/workloadIdentityPools/github-actions/providers/github`
- Secret `GCP_SERVICE_ACCOUNT`: `talentkeeper-drafts-reader@mm-nc-2051.iam.gserviceaccount.com`
- Secret `TALENTKEEPER_DRAFTS_GCS_URI`: `gs://mm-nc-2051-talentkeeper-drafts`

登録状況とGCSへの実接続は、このPRからは確認できません。

## Google Cloud側

- バケットと原稿オブジェクトを非公開にする
- `seo-024/article.md` と `seo-024/metadata.md` のように記事ごとのサブフォルダーへ配置
- サービスアカウントには対象バケットの読み取り権限だけを付与
- GitHub OIDCプロバイダは `Akarie-mpf-mockup/talentkeeper-site` の `main` からのActionsを許可する
