import fs from 'node:fs';
import path from 'node:path';
import { normalizeMetadata, readSchedule, SCHEDULE_FILE } from './promote-scheduled-articles.mjs';

function arg(name) { const i = process.argv.indexOf(name); return i === -1 ? null : process.argv[i + 1]; }
function findArticleDirs(root) {
  const found = [];
  function visit(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    if (entries.some(e => e.name === 'article.md') && /^seo-\d{3}$/.test(path.basename(dir))) {
      if (!entries.some(e => e.name === 'metadata.md')) throw new Error(`metadata.md がありません: ${dir}`);
      found.push(dir); return;
    }
    for (const e of entries) if (e.isDirectory()) visit(path.join(dir, e.name));
  }
  visit(root); return found;
}
function jstPublishAt(startDate, index) {
  const day = new Date(`${startDate}T12:00:00+09:00`);
  if (Number.isNaN(day.getTime())) throw new Error(`開始日が不正です: ${startDate}`);
  day.setUTCDate(day.getUTCDate() + Math.floor(index / 2));
  return `${day.toISOString().slice(0, 10)}T09:00:00+09:00`;
}
function copyExisting(baseDir, outputDir) {
  if (!baseDir) return [];
  if (!fs.existsSync(baseDir)) throw new Error(`既存ステージがありません: ${baseDir}`);
  fs.cpSync(baseDir, outputDir, { recursive: true });
  return readSchedule(baseDir).map(([slug, publishAt]) => ({ slug, publishAt }));
}
const sourceDir = arg('--source-dir'), outputDir = arg('--output-dir'), baseDir = arg('--base-dir'), startDate = arg('--start-date');
const from = arg('--from'), to = arg('--to');
if (!sourceDir || !outputDir || !startDate) {
  console.error('Usage: node scripts/prepare-scheduled-drafts.mjs --source-dir DIR --output-dir DIR --start-date YYYY-MM-DD [--base-dir DIR] [--from seo-042 --to seo-043]');
  process.exit(2);
}
if (fs.existsSync(outputDir) && fs.readdirSync(outputDir).length > 0) throw new Error(`出力先が空ではありません: ${outputDir}`);
fs.mkdirSync(outputDir, { recursive: true });
const existing = copyExisting(baseDir, outputDir);
const existingSlugs = new Set(existing.map(article => article.slug));
const selected = findArticleDirs(sourceDir)
  .filter(dir => (!from || path.basename(dir) >= from) && (!to || path.basename(dir) <= to))
  .sort((a, b) => path.basename(a).localeCompare(path.basename(b), undefined, { numeric: true }));
if (selected.length === 0 || selected.length % 2 !== 0) throw new Error('対象記事は2本単位で指定してください');
const added = [];
for (const [index, dir] of selected.entries()) {
  const slug = path.basename(dir);
  if (existingSlugs.has(slug)) throw new Error(`既存予定に含まれる記事です: ${slug}`);
  const target = path.join(outputDir, slug);
  fs.mkdirSync(target, { recursive: true });
  fs.copyFileSync(path.join(dir, 'article.md'), path.join(target, 'article.md'));
  fs.writeFileSync(path.join(target, 'metadata.md'), normalizeMetadata(slug, fs.readFileSync(path.join(dir, 'metadata.md'), 'utf8')));
  added.push({ slug, publishAt: jstPublishAt(startDate, index) });
}
const articles = [...existing, ...added];
fs.writeFileSync(path.join(outputDir, SCHEDULE_FILE), `${JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles }, null, 2)}\n`);
console.log(`[scheduled-drafts] preserved ${existing.length}, added ${added.length}`);
for (const article of articles) console.log(`${article.publishAt} ${article.slug}`);
