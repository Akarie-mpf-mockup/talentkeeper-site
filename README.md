# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

## 従業員の声・対応事例（SEO記事）

`content/voices/*.md` を単一の情報源として、LPのカードと記事ページの両方を生成します。

| 出力 | 生成物 |
|---|---|
| LPのVOICESセクション用データ | `src/data/voices.js`（自動生成・編集不可） |
| ハブ記事 | `dist/voices/index.html` → `/voices/` |
| 個別記事（5本） | `dist/voices/<slug>/index.html` → `/voices/<slug>/` |
| サイトマップ | `dist/sitemap.xml` |
| 商談トークスクリプト（非公開） | `docs/sales-talk-track.md` |

```bash
npm run voices   # LPカードデータ + 商談トークスクリプトのみ再生成
npm run build    # 上記 + vite build + 記事HTML + sitemap.xml
npm run preview  # 生成後のサイト全体（記事ページ含む）をローカル確認
```

### 記事を追加・修正するとき

1. `content/voices/` に `NN-<slug>.md` を追加（既存ファイルのフロントマターをコピーして書き換える）
2. `npm run build`

フロントマターの主なキー: `slug` `type`（`hub` / `case`）`caseNo` `category` `seoTitle` `h1`
`description` `keywords` `cardQuote`（LPカードの引用文）`cardSummary`（LPカードの要約）
`salesTalk`（商談トーク。記事HTMLには出力されません）

本文中の `:::cta ... :::` ブロックはCTAカードとして描画されます。

```
:::cta
title: 見出し
body: 補足文
primary: ボタン文言|/#contact
secondary: テキストリンク文言|/#how
:::
```

記事ページは `@media print` を持っているため、ブラウザの「PDFで保存」でそのまま商談資料として使えます
（ナビ・CTAボタン・関連記事は印刷時に非表示）。

### 注意

- 記事は開発サーバー（`npm run dev`）では配信されません（`dist` に生成するため）。
  表示確認は `npm run build` のあとにプレビューコマンドを実行してください。
- 記事docxにあった「公開設定・SEO実装メモ」「商談活用メモ」「編集・公開前の確認メモ」などの非公開情報は
  HTMLに出力していません。`docs/` 配下も含め、`dist` に入らないファイルはデプロイされません。

---

## トップページと詳細ページ

最初の画面の文言、ボタン名、数字は `src/data/homeHero.js` で変更できます。
機能ページの本文は `content/features.md`、企業の事例一覧は `content/case/*.md` から生成します。
`npm run build` は `/features/`、`/case/`、`/column/` のHTMLとサイトマップも出力します。
各ページのtitleとmeta descriptionは配信HTMLのheadに含まれます。お役立ち記事は `/column/` に掲載し、ナビとフッターから案内します。

## 企業導入事例

企業導入事例は `content/case/*.md` で管理します。`npm run build` により、
トップページ用の `src/data/companyCases.js`、詳細記事 `/case/<slug>/`、サイトマップを生成します。
カードデータは自動生成のため直接編集しません。記事は既存のVOICES記事と同じCSSを使用します。
掲載内容と検証範囲は `docs/reviews/company-cases-release.md` を参照してください。

## クリエイティブ素材（写真・ロゴ・動画）

`public/images/` `public/video/` の生成物はすべて `scripts/build-assets.py` の出力で、
リポジトリにコミットしてあります。**CI では実行しません**（素材の原本はローカルにのみあるため）。

```bash
python3 scripts/build-assets.py            # 写真WebP・ロゴ・OG画像を再生成
python3 scripts/build-assets.py --video    # 動画の再エンコードも行う（数分かかる）
TK_ASSETS="/path/to/素材" python3 scripts/build-assets.py   # 素材の場所を変える場合
```

| 生成物 | 内容 |
|---|---|
| `public/images/<名前>-{600,1000,1600}.webp` | 写真12点（`Photo` コンポーネントが srcset で出し分け） |
| `public/images/logo/tk-lockup.png` | ヘッダー用ロゴ（地色は `#fdf5e8` でナビ背景と一致させている） |
| `public/images/logo/tk-symbol.png` / `favicon-32.png` / `apple-touch-icon.png` | シンボル・ファビコン |
| `public/images/og/<slug>.jpg` | OG画像 1200×630（写真＋ネイビーの覆い＋ロゴ＋H1を自動合成） |
| `public/video/tk-{admin-93s,staff-43s}.mp4` + `-poster.jpg` | 動画（H.264 CRF30・720p）とポスター |

写真の割り当ては `scripts/build-assets.py` の `PHOTOS`（出力名 → 素材ファイル名）を参照。
1枚1用途で重複させていません。`NO_` で始まる素材（ボツカット）は使っていません。

### ブランドカラー（ロゴ実測値）

| 用途 | 値 |
|---|---|
| ネイビー | `#0b2351`（ラベル等の少し明るい派生色 `#123566`） |
| オレンジ（CTA） | `#fe7b01`（hover `#ff9633`） |
| クリーム（ナビ・交互セクション背景） | `#fdf5e8` |
| ダーク（動画・お問い合わせ・フッター） | `#081a3c` |

LP側は `src/App.jsx` の `C` オブジェクト、記事側は `scripts/build-articles.mjs` の CSS 変数
（`--navy` `--cta` `--cream` など）で一元管理しています。

### 掲載上の注意

- 人物写真はイメージ写真です。ヒーロー・STORY・VOICES・記事アイキャッチに「※写真はイメージです」を表示しています。
- VOICESは匿名化しているため、特定の事例と特定の人物写真が結びついて見えないよう、
  記事アイキャッチは事例の登場人物ではなく状況を示すカットを割り当てています。

企業事例の確認では、`npx playwright test tests/company-cases.spec.mjs` で
カード→記事→一覧の操作、PC・スマートフォン表示、既存記事のサイトマップ維持を検証します。
ロゴは提供原本の色・縦横比を保ち、ブランドごとのアクセントをカードと記事冒頭で揃えます。
見出しの改行は句読点を変えずに行い、PCと狭い画面の両方で確認してください。


## 資料請求・導入相談の導線

トップページと記事ヘッダーの主CTAは資料請求です。`/#contact` は資料請求、
`/#consultation` は導入相談を選択してフォームを表示します。料金欄と記事内の相談リンクは後者へ誘導します。
送信データの `requestType` とメール件名で両者を区別します。

資料請求は担当者がメールで資料を案内する方式です。自動返信・PDF添付・即時ダウンロードは実装していません。
資料請求を受けた担当者は送付資料を確認して案内し、相談申込みの場合は日程と相談内容を確認します。
通常1〜2営業日という既存の返信目安を使っています。

確認コマンド：`npm run build`、`npm run lint`、`npx playwright test tests/contact-intent.spec.mjs`。
フォーム送信はテスト内でモックし、実メールは送りません。

## 修正履歴の確認

過去のコード変更は `git log`、当時の校正・確認記録は `docs/reviews/` で確認できます。
今回の開発実行記録は `docs/agent_runs/2026-10/2026-10-04-contact-intent.md`。
変更理由・変更前後・検証結果の正本はVaultのタレントキーパー「サービスサイト/修正履歴」に保存します。
公開済みかどうかは記録の公開状態を確認してください。ローカル修正と公開反映は別です。


## お役立ち記事

本文は `content/column/seo-011/` 〜 `seo-020/` の `article.md`、SEO情報は同じフォルダーの
`metadata.md` を使用します。ZIPからこの2種類だけを取り込み、`review.md` は読み込みません。
元ファイルはそのまま保存し、本文冒頭のH1をページ見出しとして一度だけ出力します。

`npm run build` で一覧 `/column/` と詳細 `/column/seo-011/` 〜 `/column/seo-020/`、
サイトマップを生成します。記事は導入事例と同じブランド配色・共通テンプレートを使い、
表は狭い画面で横スクロールできます。本文内の出典とサービスリンクは原文を維持します。
記事確認はビルド後に `npm run preview` を実行してください。

検証: `npm run lint`、`npx playwright test tests/columns.spec.mjs tests/company-cases.spec.mjs tests/site-structure.spec.mjs tests/mobile-layout.spec.mjs --project=chromium`。
