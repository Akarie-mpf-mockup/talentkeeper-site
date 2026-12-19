import { test, expect } from '@playwright/test';
import fs from 'node:fs';

import { columnSlugs } from './published-columns.mjs';

const slugs = columnSlugs;

async function expectPublishedLinks(page) {
  const links = await page.locator('.column-list > li a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  expect(links.sort()).toEqual(slugs.map(slug => `/column/${slug}/`).sort());
}

test('all published source articles have metadata, body, links and sitemap entries', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const slug of slugs) {
    const response = await request.get(`/column/${slug}/`);
    expect(response.ok()).toBe(true);
    const html = await response.text();
    const body = fs.readFileSync(`content/column/${slug}/article.md`, 'utf8');
    const metadata = fs.readFileSync(`content/column/${slug}/metadata.md`, 'utf8');
    const title = metadata.match(/SEOタイトル：(.+)/)[1];
    const description = metadata.match(/メタディスクリプション：(.+)/)[1];
    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain(`content="${description}"`);
    expect(html).toContain(`<h1>${body.match(/^# (.+)/)[1]}</h1>`);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).toContain(`rel="canonical" href="https://www.talentkeeper.jp/column/${slug}/"`);
    expect(html).toContain('お役立ち記事一覧に戻る');
    expect(html).not.toMatch(/SEOメタデータ|サービスID：|review\.md|@@CTA/);
    expect(sitemap).toContain(`<loc>https://www.talentkeeper.jp/column/${slug}/</loc>`);
  }
});

for (const width of [320, 390, 768, 1440]) {
  test(`column navigation and every article fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/column/');
    await expectPublishedLinks(page);
    await page.locator('.column-list a').first().click();
    await expect(page).toHaveURL(/\/column\/seo-011\/$/);
    for (const slug of slugs) {
      await page.goto('/column/');
      await page.locator(`.column-list a[href="/column/${slug}/"]`).click();
      await expect(page).toHaveURL(new RegExp(`/column/${slug}/$`));
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      for (const table of await page.locator('.column-table').all()) {
        await expect(table).toHaveAttribute('tabindex', '0');
      }
      await expect(page.locator('.related-list a')).toHaveCount(4);
    }
    await page.getByRole('link', { name: 'お役立ち記事一覧に戻る', exact: true }).click();
    await expect(page).toHaveURL(/\/column\/$/);
    expect(errors).toEqual([]);
  });
}


for (const width of [390, 1440]) {
  test(`home navigation opens article list at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    if (width < 768) {
      await page.getByRole('button', { name: 'メニュー', exact: true }).click();
      await page.locator('#mobile-navigation').getByRole('link', { name: 'お役立ち記事', exact: true }).click();
    } else {
      await page.locator('nav').getByRole('link', { name: 'お役立ち記事', exact: true }).filter({ visible: true }).click();
    }
    await expect(page).toHaveURL(/\/column\/$/);
    await expectPublishedLinks(page);
  });
}
