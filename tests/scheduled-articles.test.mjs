import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { promoteScheduledArticles } from '../scripts/promote-scheduled-articles.mjs';

function fixture(root, slug) {
  const dir = path.join(root, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'article.md'), `# ${slug}\n`);
  fs.writeFileSync(path.join(dir, 'metadata.md'), `- SEOタイトル：${slug}\n- メタディスクリプション：${slug}\n`);
}
test('manifest controls due articles and promotion is idempotent', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-scheduled-'));
  const sourceDir = path.join(root, 'private'), contentDir = path.join(root, 'content', 'column');
  for (const slug of ['seo-024', 'seo-025', 'seo-026', 'seo-027']) fixture(sourceDir, slug);
  fixture(contentDir, 'seo-022');
  fs.writeFileSync(path.join(sourceDir, '_schedule.json'), JSON.stringify({ articles: [
    { slug: 'seo-024', publishAt: '2026-12-14T09:00:00+09:00' }, { slug: 'seo-025', publishAt: '2026-12-14T09:00:00+09:00' },
    { slug: 'seo-026', publishAt: '2026-12-15T09:00:00+09:00' }, { slug: 'seo-027', publishAt: '2026-12-15T09:00:00+09:00' },
  ] }));
  assert.deepEqual(promoteScheduledArticles({ sourceDir, contentDir, now: new Date('2026-12-14T08:59:59+09:00') }), []);
  assert.deepEqual(promoteScheduledArticles({ sourceDir, contentDir, now: new Date('2026-12-14T09:00:00+09:00') }), ['seo-024', 'seo-025']);
  assert.deepEqual(promoteScheduledArticles({ sourceDir, contentDir, now: new Date('2026-12-14T09:00:00+09:00') }), []);
  assert.deepEqual(promoteScheduledArticles({ sourceDir, contentDir, now: new Date('2026-12-15T09:00:00+09:00') }), ['seo-026', 'seo-027']);
  assert.equal(fs.existsSync(path.join(contentDir, 'seo-022/article.md')), true);
});
test('GCS-only next batch assignment preserves existing schedule and is idempotent', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-assign-'));
  const sourceDir = path.join(root, 'private'), contentDir = path.join(root, 'content', 'column');
  for (let i = 24; i <= 41; i++) fixture(sourceDir, `seo-${String(i).padStart(3, '0')}`);
  const existing = [];
  for (let i = 24; i <= 41; i++) existing.push({ slug: `seo-${String(i).padStart(3, '0')}`, publishAt: `2026-12-${String(14 + Math.floor((i - 24) / 2)).padStart(2, '0')}T09:00:00+09:00` });
  fs.writeFileSync(path.join(sourceDir, '_schedule.json'), JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles: existing }));
  fixture(sourceDir, 'seo-042');
  fixture(sourceDir, 'seo-043');
  const script = path.join(process.cwd(), 'scripts/assign-scheduled-drafts.mjs');
  const args = ['--source-dir', sourceDir, '--content-dir', contentDir, '--now', '2026-12-14T09:00:00+09:00'];
  assert.equal(spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' }).status, 0);
  const first = fs.readFileSync(path.join(sourceDir, '_schedule.json'), 'utf8');
  assert.equal(spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' }).status, 0);
  const second = fs.readFileSync(path.join(sourceDir, '_schedule.json'), 'utf8');
  assert.equal(second, first);
  const manifest = JSON.parse(second);
  assert.deepEqual(manifest.articles.slice(0, 18), existing);
  assert.deepEqual(manifest.articles.slice(18), [
    { slug: 'seo-042', publishAt: '2026-12-23T09:00:00+09:00' },
    { slug: 'seo-043', publishAt: '2026-12-23T09:00:00+09:00' },
  ]);
});
