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
function fixedSchedule() {
  return Array.from({ length: 18 }, (_, index) => {
    const number = index + 24;
    return {
      slug: `seo-${String(number).padStart(3, '0')}`,
      publishAt: `2026-12-${String(14 + Math.floor(index / 2)).padStart(2, '0')}T09:00:00+09:00`,
    };
  });
}
function makeGcsSource(root, includeNext = true) {
  const source = path.join(root, 'private');
  for (const article of fixedSchedule()) fixture(source, article.slug);
  if (includeNext) {
    fixture(source, 'seo-042');
    fixture(source, 'seo-043');
  }
  fs.writeFileSync(path.join(source, '_schedule.json'), JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles: fixedSchedule() }));
  return source;
}
function makePublishedContent(root) {
  const content = path.join(root, 'content', 'column');
  for (let number = 22; number <= 41; number++) fixture(content, `seo-${String(number).padStart(3, '0')}`);
  return content;
}
function runAssign(sourceDir, contentDir) {
  const script = path.join(process.cwd(), 'scripts/assign-scheduled-drafts.mjs');
  return spawnSync(process.execPath, [script, '--source-dir', sourceDir, '--content-dir', contentDir], { encoding: 'utf8' });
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

test('article added day, next scheduled run, and later normal deploy reproduce the same JST schedule', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-jst-runs-'));
  const addedDaySource = makeGcsSource(root);
  const addedDayContent = path.join(root, 'added-day-content');
  fs.mkdirSync(addedDayContent, { recursive: true });
  assert.equal(runAssign(addedDaySource, addedDayContent).status, 0);
  const assigned = JSON.parse(fs.readFileSync(path.join(addedDaySource, '_schedule.json'), 'utf8'));
  assert.deepEqual(assigned.articles.slice(-2), [
    { slug: 'seo-042', publishAt: '2026-12-23T09:00:00+09:00' },
    { slug: 'seo-043', publishAt: '2026-12-23T09:00:00+09:00' },
  ]);

  const nextRunRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-next-run-'));
  const nextRunSource = makeGcsSource(nextRunRoot);
  const nextRunContent = makePublishedContent(nextRunRoot);
  assert.equal(runAssign(nextRunSource, nextRunContent).status, 0);
  const nextSchedule = JSON.parse(fs.readFileSync(path.join(nextRunSource, '_schedule.json'), 'utf8'));
  assert.deepEqual(nextSchedule.articles.slice(-2), assigned.articles.slice(-2));
  assert.deepEqual(promoteScheduledArticles({ sourceDir: nextRunSource, contentDir: nextRunContent, now: new Date('2026-12-23T09:00:00+09:00') }), ['seo-042', 'seo-043']);

  const normalDeployRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-normal-deploy-'));
  const normalDeploySource = makeGcsSource(normalDeployRoot);
  const normalDeployContent = makePublishedContent(normalDeployRoot);
  assert.equal(runAssign(normalDeploySource, normalDeployContent).status, 0);
  assert.deepEqual(promoteScheduledArticles({ sourceDir: normalDeploySource, contentDir: normalDeployContent, now: new Date('2026-12-24T09:00:00+09:00') }), ['seo-042', 'seo-043']);
  assert.equal(fs.existsSync(path.join(normalDeployContent, 'seo-042/article.md')), true);
  assert.equal(fs.existsSync(path.join(normalDeployContent, 'seo-043/article.md')), true);
});
