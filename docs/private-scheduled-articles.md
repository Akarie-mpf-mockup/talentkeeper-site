# 非公開原稿を使った予約公開

## 動作

`.github/workflows/scheduled-articles.yml` と `.github/workflows/deploy.yml` は、非公開Google Cloud Storageバケットから原稿を一時取得し、公開日時を迎えた記事だけを `content/column/` にコピーしてから既存の `npm run build` とGitHub Pagesデプロイを実行します。前者は毎日00:00 UTC（日本時間09:00）の定時実行、後者は通常の `main` push 用です。

原稿はGitHubリポジトリへ保存しません。未来の記事は `content/column/` にコピーされないため、一覧、サイトマップ、直接URLのいずれにも出力されません。既に同一内容が公開済みなら再コピーせず、内容が異なる場合はデプロイを停止します。

## 有効化に必要な設定

マージ後、`github-pages` Environmentに次を設定してください。

### GitHub Environment: `github-pages`

- Secret `GCP_WORKLOAD_IDENTITY_PROVIDER`: `projects/18173134733/locations/global/workloadIdentityPools/github-actions/providers/github`
- Secret `GCP_SERVICE_ACCOUNT`: `talentkeeper-drafts-reader@mm-nc-2051.iam.gserviceaccount.com`
- Secret `TALENTKEEPER_DRAFTS_GCS_URI`: `gs://mm-nc-2051-talentkeeper-drafts`

`github-pages` Environmentに設定すると、既存のPagesデプロイと同じ公開保護境界で管理できます。

### Google Cloud Storage

- バケットを公開せず、原稿オブジェクトを非公開にする
- `seo-024/article.md` と `seo-024/metadata.md` のように、記事ごとのサブフォルダーへ配置
- サービスアカウントには対象バケットの読み取り権限だけを付与

### Google Cloud Workload Identity Federation

GitHub OIDCプロバイダと、`main`ブランチからのActionsだけを許可する属性条件を設定してください。

- プロバイダ: `projects/18173134733/locations/global/workloadIdentityPools/github-actions/providers/github`
- サービスアカウント: `talentkeeper-drafts-reader@mm-nc-2051.iam.gserviceaccount.com`
- 対象リポジトリ: `Akarie-mpf-mockup/talentkeeper-site`
- 対象ブランチ: `main`

ActionsのOIDC設定またはサービスアカウントの読み取り権限が不足している場合、原稿取得で失敗し、Pagesデプロイは実行されません。
