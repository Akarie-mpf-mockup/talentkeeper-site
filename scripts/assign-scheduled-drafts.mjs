import fs from 'node:fs';
import path from 'node:path';
import { readSchedule, SCHEDULE_FILE } from './promote-scheduled-articles.mjs';

function arg(name) { const i = process.argv.indexOf(name); return i === -1 ? null : process.argv[i + 1]; }
function findCompleteArticles(root) {
  const found = [];
  function visit(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    if (/^seo-\d{3}$/.test(path.basename(dir))) {
      if (entries.some(e => e.name === 'article.md') && entries.some(e => e.name === 'metadata.md')) found.push(path.basename(dir));
      return;
    }
    for (const entry of entries) if (entry.isDirectory()) visit(path.join(dir, entry.name));
  }
  visit(root);
  return [...new Set(found)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
function nextDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}
function nextOpenSlot(existing, counts) {
  let date = existing.length > 0
    ? existing.map(article => article.publishAt.slice(0, 10)).sort().at(-1)
    : new Date().toISOString().slice(0, 10);
  if ((counts.get(date) ?? 0) >= 2) date = nextDate(date);
  return `${date}T09:00:00+09:00`;
}
const sourceDir = arg('--source-dir'), contentDir = arg('--content-dir');
if (!sourceDir || !contentDir) {
  console.error('Usage: node scripts/assign-scheduled-drafts.mjs --source-dir DIR --content-dir DIR');
  process.exit(2);
}
const existing = readSchedule(sourceDir).map(([slug, publishAt]) => ({ slug, publishAt }));
const registered = new Set(existing.map(article => article.slug));
const counts = new Map();
for (const article of existing) {
  const date = article.publishAt.slice(0, 10);
  counts.set(date, (counts.get(date) ?? 0) + 1);
}
const published = new Set(fs.existsSync(contentDir)
  ? fs.readdirSync(contentDir, { withFileTypes: true }).filter(entry => entry.isDirectory() && /^seo-\d{3}$/.test(entry.name)).map(entry => entry.name)
  : []);
const added = [];
for (const slug of findCompleteArticles(sourceDir)) {
  if (registered.has(slug) || published.has(slug)) continue;
  const publishAt = nextOpenSlot(existing, counts);
  const date = publishAt.slice(0, 10);
  counts.set(date, (counts.get(date) ?? 0) + 1);
  registered.add(slug);
  existing.push({ slug, publishAt });
  added.push({ slug, publishAt });
}
fs.writeFileSync(path.join(sourceDir, SCHEDULE_FILE), `${JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles: existing }, null, 2)}\n`);
console.log(`[scheduled-drafts] preserved ${existing.length - added.length}, assigned ${added.length}`);
for (const article of added) console.log(`${article.publishAt} ${article.slug}`);
