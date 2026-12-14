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
test('next batch preserves existing 18 articles and schedule', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-prepare-'));
  const baseDir = path.join(root, 'base'), sourceDir = path.join(root, 'source'), outputDir = path.join(root, 'output');
  const existing = [];
  for (let i = 24; i <= 41; i++) {
    const slug = `seo-${String(i).padStart(3, '0')}`;
    fixture(baseDir, slug);
    existing.push({ slug, publishAt: `2026-12-${String(14 + Math.floor((i - 24) / 2)).padStart(2, '0')}T09:00:00+09:00` });
  }
  fs.writeFileSync(path.join(baseDir, '_schedule.json'), JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles: existing }));
  fixture(sourceDir, 'seo-042');
  fixture(sourceDir, 'seo-043');
  const result = spawnSync(process.execPath, [path.join(process.cwd(), 'scripts/prepare-scheduled-drafts.mjs'), '--source-dir', sourceDir, '--base-dir', baseDir, '--output-dir', outputDir, '--start-date', '2026-12-23', '--from', 'seo-042', '--to', 'seo-043'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, '_schedule.json'), 'utf8'));
  assert.equal(manifest.articles.length, 20);
  assert.deepEqual(manifest.articles.slice(0, 18), existing);
  assert.deepEqual(manifest.articles.slice(18), [
    { slug: 'seo-042', publishAt: '2026-12-23T09:00:00+09:00' },
    { slug: 'seo-043', publishAt: '2026-12-23T09:00:00+09:00' },
  ]);
  assert.equal(fs.existsSync(path.join(outputDir, 'seo-024/article.md')), true);
  assert.equal(fs.existsSync(path.join(outputDir, 'seo-043/metadata.md')), true);
});
