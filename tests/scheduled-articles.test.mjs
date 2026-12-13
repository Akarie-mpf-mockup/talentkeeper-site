import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promoteScheduledArticles } from '../scripts/promote-scheduled-articles.mjs';

function fixture(root, slug) {
  const dir = path.join(root, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'article.md'), `# ${slug}\n`);
  const titleKey = slug === 'seo-026' ? 'SEOタイトル・H1' : 'SEOタイトル';
  const separator = slug === 'seo-026' ? ' ' : '：';
  fs.writeFileSync(path.join(dir, 'metadata.md'), `- ${titleKey}${separator}${slug}\n- メタディスクリプション${separator}${slug}\n`);
}

test('promotes only due articles and is idempotent', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talentkeeper-scheduled-'));
  const sourceDir = path.join(root, 'private');
  const contentDir = path.join(root, 'content', 'column');
  fixture(sourceDir, 'seo-024');
  fixture(sourceDir, 'seo-025');
  fixture(sourceDir, 'seo-026');
  fixture(sourceDir, 'seo-027');
  fixture(contentDir, 'seo-022');
  fs.writeFileSync(path.join(sourceDir, '_schedule.json'), JSON.stringify({
    articles: [
      { slug: 'seo-024', publishAt: '2026-12-14T09:00:00+09:00' },
      { slug: 'seo-025', publishAt: '2026-12-14T09:00:00+09:00' },
      { slug: 'seo-026', publishAt: '2026-12-15T09:00:00+09:00' },
      { slug: 'seo-027', publishAt: '2026-12-15T09:00:00+09:00' },
    ],
  }));

  assert.deepEqual(promoteScheduledArticles({
    sourceDir, contentDir, now: new Date('2026-12-14T08:59:59+09:00'),
  }), []);
  assert.equal(fs.existsSync(path.join(contentDir, 'seo-024')), false);
  assert.equal(fs.existsSync(path.join(contentDir, 'seo-022/article.md')), true);

  assert.deepEqual(promoteScheduledArticles({
    sourceDir, contentDir, now: new Date('2026-12-14T09:00:00+09:00'),
  }), ['seo-024', 'seo-025']);
  assert.equal(fs.existsSync(path.join(contentDir, 'seo-024/article.md')), true);
  assert.equal(fs.existsSync(path.join(contentDir, 'seo-026/article.md')), false);
  assert.match(fs.readFileSync(path.join(contentDir, 'seo-024/metadata.md'), 'utf8'), /SEOタイトル：seo-024/);

  assert.deepEqual(promoteScheduledArticles({
    sourceDir, contentDir, now: new Date('2026-12-14T09:00:00+09:00'),
  }), []);

  assert.deepEqual(promoteScheduledArticles({
    sourceDir, contentDir, now: new Date('2026-12-15T09:00:00+09:00'),
  }), ['seo-026', 'seo-027']);
  assert.match(fs.readFileSync(path.join(contentDir, 'seo-026/metadata.md'), 'utf8'), /SEOタイトル：seo-026/);
});
