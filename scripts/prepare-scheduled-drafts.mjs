import fs from 'node:fs';
import path from 'node:path';
import { normalizeMetadata, SCHEDULE_FILE } from './promote-scheduled-articles.mjs';

function arg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1];
}

function findArticleDirs(root) {
  const found = [];
  function visit(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    if (entries.some(entry => entry.name === 'article.md') && path.basename(dir).match(/^seo-\d{3}$/)) {
      if (!entries.some(entry => entry.name === 'metadata.md')) throw new Error(`metadata.md がありません: ${dir}`);
      found.push(dir);
      return;
    }
    for (const entry of entries) if (entry.isDirectory()) visit(path.join(dir, entry.name));
  }
  visit(root);
  return found;
}

function jstPublishAt(startDate, index) {
  const day = new Date(`${startDate}T12:00:00+09:00`);
  if (Number.isNaN(day.getTime())) throw new Error(`開始日が不正です: ${startDate}`);
  day.setUTCDate(day.getUTCDate() + Math.floor(index / 2));
  return `${day.toISOString().slice(0, 10)}T09:00:00+09:00`;
}

const sourceDir = arg('--source-dir');
const outputDir = arg('--output-dir');
const startDate = arg('--start-date');
const from = arg('--from');
const to = arg('--to');
if (!sourceDir || !outputDir || !startDate) {
  console.error('Usage: node scripts/prepare-scheduled-drafts.mjs --source-dir DIR --output-dir DIR --start-date YYYY-MM-DD [--from seo-024 --to seo-041]');
  process.exit(2);
}
if (fs.existsSync(outputDir) && fs.readdirSync(outputDir).length > 0) throw new Error(`出力先が空ではありません: ${outputDir}`);

const selected = findArticleDirs(sourceDir)
  .filter(dir => (!from || path.basename(dir) >= from) && (!to || path.basename(dir) <= to))
  .sort((a, b) => path.basename(a).localeCompare(path.basename(b), undefined, { numeric: true }));
if (selected.length === 0 || selected.length % 2 !== 0) throw new Error('対象記事は2本単位で指定してください');
fs.mkdirSync(outputDir, { recursive: true });
const articles = [];
for (const [index, dir] of selected.entries()) {
  const slug = path.basename(dir);
  const target = path.join(outputDir, slug);
  fs.mkdirSync(target, { recursive: true });
  fs.copyFileSync(path.join(dir, 'article.md'), path.join(target, 'article.md'));
  fs.writeFileSync(path.join(target, 'metadata.md'), normalizeMetadata(slug, fs.readFileSync(path.join(dir, 'metadata.md'), 'utf8')));
  articles.push({ slug, publishAt: jstPublishAt(startDate, index) });
}
fs.writeFileSync(path.join(outputDir, SCHEDULE_FILE), `${JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles }, null, 2)}\n`);
console.log(`[scheduled-drafts] prepared ${articles.length} articles`);
for (const article of articles) console.log(`${article.publishAt} ${article.slug}`);
