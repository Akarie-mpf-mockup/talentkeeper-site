import { expect, test } from '@playwright/test';

const sections = [
  '入社3ヶ月・半年の早期離職を防ぐ、入社後フォロー',
  '離職の予兆を早期に把握し、経営者・人事が動ける情報に',
  '介護・医療・小売など、さまざまな業種の導入事例',
  '働く人の声',
  '資料請求（無料）・お問い合わせ',
];

test('top page heading order and both document request entries on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('離職防止・定着支援サービス「TalentKeeper」');
  await expect(page.locator('h2')).toHaveText(sections);
  const headerCta = page.getByRole('link', { name: '資料請求', exact: true });
  const heroCta = page.getByRole('link', { name: '資料を請求する（無料）', exact: true });
  await expect(headerCta).toBeInViewport({ ratio: 1 });
  await expect(heroCta).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.home-hero dl')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#pricing')).toContainText('個別見積もり');
  await expect(page.locator('body')).not.toContainText(/月額換算|33%お得|¥[0-9]|月額料金5万円/);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(headerCta).toBeInViewport({ ratio: 1 });
  await headerCta.click();
  await expect(page.locator('#request-type')).toHaveValue('資料請求');
});

test('new pages serve distinct static HTML and link to their intended content', async ({ page, request }) => {
  for (const [path, heading] of [['/features/', 'TalentKeeperの特長と機能'], ['/case/', '導入事例一覧'], ['/column/', 'お役立ち記事']]) {
    const html = await (await request.get(path)).text();
    expect(html).toContain('<h1>' + heading + '</h1>');
    expect(html).toContain('rel="canonical" href="https://www.talentkeeper.jp' + path + '"');
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('nav a[href="/column/"]')).toHaveCount(1);
  }
  await page.goto('/case/');
  await expect(page.locator('main a[href^="/case/"]')).toHaveCount(2);
  await page.goto('/features/');
  await expect(page.locator('main h2')).toHaveCount(4);
  await expect(page.locator('main')).toContainText('産業カウンセラー');
});
