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
    return { slug: `seo-${String(number).padStart(3, '0')}`, publishAt: `2026-12-${String(14 + Math.floor(index / 2)).padStart(2, '0')}T09:00:00+09:00` };
  });
}
function makeGcsSource(root, slugs = ['seo-042', 'seo-043']) {
  const source = path.join(root, 'private');
  for (const article of fixedSchedule()) fixture(source, article.slug);
  for (const slug of slugs) fixture(source, slug);
  fs.writeFileSync(path.join(source, '_schedule.json'), JSON.stringify({ version: 1, timezone: 'Asia/Tokyo', articles: fixedSchedule() }));
  return source;
}
function makePublishedContent(root, max = 41) {
  const content = path.join(root, 'content', 'column');
  for (let number = 22; number <= max; number++) fixture(content, `seo-${String(number).padStart(3, '0')}`);
  return content;
}
function runAssign(sourceDir, contentDir, uploadedAt) {
  const script = path.join(process.cwd(), 'scripts/assign-scheduled-drafts.mjs');
  const args = ['--source-dir', sourceDir, '--content-dir', contentDir];
  if (uploadedAt) args.push('--uploaded-at', uploadedAt);
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}
function repositoryRoot() {
  let current = process.cwd();
  while (current !== path.dirname(current)) {
    if (fs.existsSync(path.join(current, '.github', 'workflows'))) return current;
    current = path.dirname(current);
  }
  throw new Error('repository root not found');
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

test('December schedule ending before January upload uses future JST slots', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-january-'));
  const source = makeGcsSource(root, ['seo-042', 'seo-043', 'seo-044', 'seo-045']);
  const content = makePublishedContent(root);
  assert.equal(runAssign(source, content, '2027-01-01T10:00:00+09:00').status, 0);
  const manifest = JSON.parse(fs.readFileSync(path.join(source, '_schedule.json'), 'utf8'));
  assert.deepEqual(manifest.articles.slice(-4), [
    { slug: 'seo-042', publishAt: '2027-01-02T09:00:00+09:00' },
    { slug: 'seo-043', publishAt: '2027-01-02T09:00:00+09:00' },
    { slug: 'seo-044', publishAt: '2027-01-03T09:00:00+09:00' },
    { slug: 'seo-045', publishAt: '2027-01-03T09:00:00+09:00' },
  ]);
  const persistentSchedule = fs.readFileSync(path.join(source, '_schedule.json'));

  const nextRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-january-next-'));
  const nextSource = makeGcsSource(nextRoot, ['seo-042', 'seo-043', 'seo-044', 'seo-045']);
  const nextContent = makePublishedContent(nextRoot);
  fs.writeFileSync(path.join(nextSource, '_schedule.json'), persistentSchedule);
  assert.equal(runAssign(nextSource, nextContent, '2027-01-02T09:00:00+09:00').status, 0);
  assert.deepEqual(promoteScheduledArticles({ sourceDir: nextSource, contentDir: nextContent, now: new Date('2027-01-02T09:00:00+09:00') }), ['seo-042', 'seo-043']);
  assert.deepEqual(promoteScheduledArticles({ sourceDir: nextSource, contentDir: nextContent, now: new Date('2027-01-03T09:00:00+09:00') }), ['seo-044', 'seo-045']);

  const normalRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-january-normal-'));
  const normalSource = makeGcsSource(normalRoot, ['seo-042', 'seo-043', 'seo-044', 'seo-045']);
  const normalContent = makePublishedContent(normalRoot, 45);
  fs.writeFileSync(path.join(normalSource, '_schedule.json'), persistentSchedule);
  assert.equal(runAssign(normalSource, normalContent, '2027-01-04T09:00:00+09:00').status, 0);
  assert.deepEqual(promoteScheduledArticles({ sourceDir: normalSource, contentDir: normalContent, now: new Date('2027-01-04T09:00:00+09:00') }), []);
  assert.equal(fs.existsSync(path.join(normalContent, 'seo-042/article.md')), true);
  assert.equal(fs.existsSync(path.join(normalContent, 'seo-045/article.md')), true);
});

test('workflow trigger and schedule persistence are explicit', () => {
  const root = repositoryRoot();
  const scheduled = fs.readFileSync(path.join(root, '.github/workflows/scheduled-articles.yml'), 'utf8');
  const deploy = fs.readFileSync(path.join(root, '.github/workflows/deploy.yml'), 'utf8');
  assert.match(scheduled, /cron: "0 0 \* \* \*"/);
  assert.doesNotMatch(scheduled, /\n  push:/);
  assert.match(deploy, /\n  push:\n    branches: \["main"\]/);
  for (const workflow of [scheduled, deploy]) {
    assert.match(workflow, /contents: write/);
    assert.match(workflow, /cp data\/scheduled-articles\.json \.private-drafts\/_schedule\.json/);
    assert.match(workflow, /git push origin HEAD:main/);
  }
  assert.equal(fs.existsSync(path.join(root, 'data/scheduled-articles.json')), true);
});
