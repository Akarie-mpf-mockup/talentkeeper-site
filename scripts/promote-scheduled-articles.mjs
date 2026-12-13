import fs from 'node:fs';
import path from 'node:path';

export const PUBLISH_SCHEDULE = Object.freeze([
  ['seo-024', '2026-12-14T09:00:00+09:00'],
  ['seo-025', '2026-12-14T09:00:00+09:00'],
  ['seo-026', '2026-12-15T09:00:00+09:00'],
  ['seo-027', '2026-12-15T09:00:00+09:00'],
  ['seo-028', '2026-12-16T09:00:00+09:00'],
  ['seo-029', '2026-12-16T09:00:00+09:00'],
  ['seo-030', '2026-12-17T09:00:00+09:00'],
  ['seo-031', '2026-12-17T09:00:00+09:00'],
  ['seo-032', '2026-12-18T09:00:00+09:00'],
  ['seo-033', '2026-12-18T09:00:00+09:00'],
  ['seo-034', '2026-12-19T09:00:00+09:00'],
  ['seo-035', '2026-12-19T09:00:00+09:00'],
  ['seo-036', '2026-12-20T09:00:00+09:00'],
  ['seo-037', '2026-12-20T09:00:00+09:00'],
  ['seo-038', '2026-12-21T09:00:00+09:00'],
  ['seo-039', '2026-12-21T09:00:00+09:00'],
  ['seo-040', '2026-12-22T09:00:00+09:00'],
  ['seo-041', '2026-12-22T09:00:00+09:00'],
]);
export const SCHEDULE_FILE = '_schedule.json';

const REQUIRED_FILES = ['article.md', 'metadata.md'];

export function normalizeMetadata(slug, raw) {
  const lines = raw.split(/\r?\n/).map(line => {
    const match = line.match(/^-\s+([^：\s　]+?)(?:：|[\s　]+)(.*)$/);
    if (!match) return line;
    const key = match[1] === 'SEOタイトル・H1' ? 'SEOタイトル' : match[1];
    return `- ${key}：${match[2]}`;
  });
  if (lines[0]?.startsWith('# SEOメタデータ')) lines[0] = `# ${slug} SEOメタデータ`;
  return lines.join('\n');
}

export function readSchedule(sourceDir) {
  const schedulePath = path.join(sourceDir, SCHEDULE_FILE);
  if (!fs.existsSync(schedulePath)) return PUBLISH_SCHEDULE;
  const manifest = JSON.parse(fs.readFileSync(schedulePath, 'utf8'));
  if (!Array.isArray(manifest.articles)) throw new Error(`${SCHEDULE_FILE} に articles 配列がありません`);
  const schedule = manifest.articles.map(entry => [entry.slug, entry.publishAt]);
  const seen = new Set();
  for (const [slug, publishAt] of schedule) {
    if (!/^seo-\d{3}$/.test(slug) || seen.has(slug) || Number.isNaN(new Date(publishAt).getTime())) {
      throw new Error(`${SCHEDULE_FILE} の記事または公開日時が不正です: ${slug}`);
    }
    seen.add(slug);
  }
  return schedule;
}

export function promoteScheduledArticles({ sourceDir, contentDir, now = new Date() }) {
  const due = readSchedule(sourceDir).filter(([, publishAt]) => new Date(publishAt) <= now);
  const promoted = [];

  for (const [slug] of due) {
    const sourceArticleDir = path.join(sourceDir, slug);
    const targetArticleDir = path.join(contentDir, slug);
    for (const file of REQUIRED_FILES) {
      const source = path.join(sourceArticleDir, file);
      const target = path.join(targetArticleDir, file);
      if (!fs.existsSync(source)) throw new Error(`非公開原稿に必須ファイルがありません: ${source}`);
      const sourceBody = file === 'metadata.md'
        ? Buffer.from(normalizeMetadata(slug, fs.readFileSync(source, 'utf8')))
        : fs.readFileSync(source);
      if (fs.existsSync(target)) {
        const targetBody = fs.readFileSync(target);
        if (!sourceBody.equals(targetBody)) {
          throw new Error(`公開済み記事と非公開原稿が一致しません: ${target}`);
        }
      } else {
        fs.mkdirSync(targetArticleDir, { recursive: true });
        if (file === 'metadata.md') fs.writeFileSync(target, sourceBody);
        else fs.copyFileSync(source, target);
        if (file === 'metadata.md') promoted.push(slug);
      }
    }
  }
  return promoted;
}

function arg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1];
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const sourceDir = arg('--source-dir');
  const contentDir = arg('--content-dir');
  const now = arg('--now');
  if (!sourceDir || !contentDir) {
    console.error('Usage: node scripts/promote-scheduled-articles.mjs --source-dir DIR --content-dir DIR [--now ISO]');
    process.exit(2);
  }
  const promoted = promoteScheduledArticles({
    sourceDir,
    contentDir,
    now: now ? new Date(now) : new Date(),
  });
  console.log(`[scheduled-articles] promoted: ${promoted.join(', ') || 'none'}`);
}
