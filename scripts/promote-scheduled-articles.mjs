import fs from 'node:fs';
import path from 'node:path';

export const PUBLISH_SCHEDULE = Object.freeze([
  ['seo-024', '2026-12-14T09:00:00+09:00'], ['seo-025', '2026-12-14T09:00:00+09:00'],
  ['seo-026', '2026-12-15T09:00:00+09:00'], ['seo-027', '2026-12-15T09:00:00+09:00'],
  ['seo-028', '2026-12-16T09:00:00+09:00'], ['seo-029', '2026-12-16T09:00:00+09:00'],
  ['seo-030', '2026-12-17T09:00:00+09:00'], ['seo-031', '2026-12-17T09:00:00+09:00'],
  ['seo-032', '2026-12-18T09:00:00+09:00'], ['seo-033', '2026-12-18T09:00:00+09:00'],
  ['seo-034', '2026-12-19T09:00:00+09:00'], ['seo-035', '2026-12-19T09:00:00+09:00'],
  ['seo-036', '2026-12-20T09:00:00+09:00'], ['seo-037', '2026-12-20T09:00:00+09:00'],
  ['seo-038', '2026-12-21T09:00:00+09:00'], ['seo-039', '2026-12-21T09:00:00+09:00'],
  ['seo-040', '2026-12-22T09:00:00+09:00'], ['seo-041', '2026-12-22T09:00:00+09:00'],
]);
export const SCHEDULE_FILE = '_schedule.json';
const REQUIRED_FILES = ['article.md', 'metadata.md'];

export function normalizeMetadata(slug, raw) {
  return raw.split(/\r?\n/).map(line => {
    const match = line.match(/^-\s+([^：\s　]+?)(?:：|[\s　]+)(.*)$/);
    if (!match) return line;
    const key = match[1] === 'SEOタイトル・H1' ? 'SEOタイトル' : match[1];
    return `- ${key}：${match[2]}`;
  }).join('\n');
}
export function readSchedule(sourceDir) {
  const file = path.join(sourceDir, SCHEDULE_FILE);
  if (!fs.existsSync(file)) return PUBLISH_SCHEDULE;
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(manifest.articles)) throw new Error(`${SCHEDULE_FILE} に articles 配列がありません`);
  const seen = new Set();
  const schedule = manifest.articles.map(e => [e.slug, e.publishAt]);
  for (const [slug, publishAt] of schedule) {
    if (!/^seo-\d{3}$/.test(slug) || seen.has(slug) || Number.isNaN(new Date(publishAt).getTime())) throw new Error(`${SCHEDULE_FILE} の記事または公開日時が不正です: ${slug}`);
    seen.add(slug);
  }
  return schedule;
}
export function promoteScheduledArticles({ sourceDir, contentDir, now = new Date() }) {
  const promoted = [];
  for (const [slug, at] of readSchedule(sourceDir).filter(([, publishAt]) => new Date(publishAt) <= now)) {
    const sourceDirForArticle = path.join(sourceDir, slug), targetDir = path.join(contentDir, slug);
    for (const file of REQUIRED_FILES) {
      const source = path.join(sourceDirForArticle, file), target = path.join(targetDir, file);
      if (!fs.existsSync(source)) throw new Error(`非公開原稿に必須ファイルがありません: ${source}`);
      const sourceBody = file === 'metadata.md' ? Buffer.from(normalizeMetadata(slug, fs.readFileSync(source, 'utf8'))) : fs.readFileSync(source);
      if (fs.existsSync(target)) {
        if (!sourceBody.equals(fs.readFileSync(target))) throw new Error(`公開済み記事と非公開原稿が一致しません: ${target}`);
      } else {
        fs.mkdirSync(targetDir, { recursive: true });
        if (file === 'metadata.md') fs.writeFileSync(target, sourceBody); else fs.copyFileSync(source, target);
        if (file === 'metadata.md') promoted.push(slug);
      }
    }
  }
  return promoted;
}
function arg(name) { const i = process.argv.indexOf(name); return i === -1 ? null : process.argv[i + 1]; }
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const sourceDir = arg('--source-dir'), contentDir = arg('--content-dir'), now = arg('--now');
  if (!sourceDir || !contentDir) { console.error('Usage: node scripts/promote-scheduled-articles.mjs --source-dir DIR --content-dir DIR [--now ISO]'); process.exit(2); }
  console.log(`[scheduled-articles] promoted: ${promoteScheduledArticles({ sourceDir, contentDir, now: now ? new Date(now) : new Date() }).join(', ') || 'none'}`);
}
