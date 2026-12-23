import { test, expect, type Page } from '@playwright/test';

// The counter runs only on the live address, so serve the built site there.
const LIVE = 'https://www.matthewgarner.me';
async function live(page: Page, base: string) {
  await page.route(`${LIVE}/**`, async (route) => {
    const response = await route.fetch({ url: route.request().url().replace(LIVE, base) });
    await route.fulfill({ response });
  });
}
const queued = (page: Page) => page.evaluate(() => {
  const queue = (window as unknown as { vaq?: unknown[][] }).vaq ?? [];
  const beforeSend = queue.find(([name]) => name === 'beforeSend')?.[1] as ((event: object) => object | null) | undefined;
  return { views: queue.filter(([name]) => name === 'pageview').map(([, data]) => data), sent: beforeSend?.({ url: location.href }) };
});

test('a visit sends the page address without its query or fragment', async ({ page, baseURL }) => {
  await live(page, baseURL!);
  await page.goto(`${LIVE}/about?from=secret#secret`);
  expect(await queued(page)).toEqual({ views: [{ path: '/about' }], sent: { url: `${LIVE}/about` } });
});

test('a reader can switch counting off and on again', async ({ page, baseURL }) => {
  await live(page, baseURL!);
  await page.goto(`${LIVE}/privacy`);
  await expect(page.getByRole('status')).toHaveText('Your visits here are counted.');
  await page.getByRole('button', { name: 'Don’t count my visits' }).click();
  await expect(page.getByRole('status')).toHaveText('Your visits here are not counted.');
  expect((await queued(page)).sent).toBeNull();
  await page.goto(`${LIVE}/about`);
  expect((await queued(page)).views).toEqual([]);
  await page.goto(`${LIVE}/privacy`);
  await page.getByRole('button', { name: 'Count my visits', exact: true }).click();
  await page.goto(`${LIVE}/about`);
  expect((await queued(page)).views).toHaveLength(1);
});

test('previews and local copies count nothing', async ({ page }) => {
  await page.goto('/about');
  expect((await queued(page)).views).toEqual([]);
});
