# 非公開原稿を使った予約公開

## 動作

`.github/workflows/scheduled-articles.yml` は、毎日00:00 UTC（日本時間09:00）に起動します。実行時に非公開S3バケットから原稿を一時取得し、公開日時を迎えた記事だけを `content/column/` にコピーしてから既存の `npm run build` とGitHub Pagesデプロイを実行します。

原稿はGitHubリポジトリへ保存しません。未来の記事は `content/column/` にコピーされないため、一覧、サイトマップ、直接URLのいずれにも出力されません。既に同一内容が公開済みなら再コピーせず、内容が異なる場合はデプロイを停止します。

## 有効化に必要な設定

現時点でこのリポジトリには非公開ストレージへの認証設定がないため、マージ後に次を設定してください。

### GitHub Environment: `github-pages`

- Secret `TALENTKEEPER_AWS_ROLE_ARN`: GitHub Actionsが引き受けるAWS IAM Role ARN
- Secret `TALENTKEEPER_DRAFTS_S3_URI`: 例 `s3://非公開バケット/talentkeeper/column/`
- Variable `TALENTKEEPER_AWS_REGION`: 例 `ap-northeast-1`

`github-pages` Environmentに設定すると、既存のPagesデプロイと同じ公開保護境界で管理できます。

### S3

- バケットはBlock Public Accessを有効化し、原稿オブジェクトを公開しない
- `seo-024/article.md` と `seo-024/metadata.md` のように、記事ごとのサブフォルダーへ配置
- IAM Roleには対象バケットの対象プレフィックスに対する `s3:ListBucket` と `s3:GetObject` だけを許可

### AWS IAM OIDC trust policy

GitHub OIDC provider（`token.actions.githubusercontent.com`）を設定し、trust policyを少なくとも次の条件に絞ってください。

- `aud`: `sts.amazonaws.com`
- `sub`: `repo:Akarie-mpf-mockup/talentkeeper-site:ref:refs/heads/main`

Actionsの権限とIAM Roleの読み取り権限が不足している場合、非公開原稿の取得で失敗し、Pagesデプロイは実行されません。
