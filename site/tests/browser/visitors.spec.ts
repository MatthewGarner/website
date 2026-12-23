import { test, expect, type Page } from '@playwright/test';

const NATURE = 'https://nature.matthewgarner.me/';
const visitors = (page: Page) => page.locator('[data-lakeside-visitors]');
const field = (page: Page) => page.locator('.made').getByRole('link', { name: 'The Shifting Field' });
// Stands in for the other site, so nothing here depends on the network.
const standIn = (page: Page) => page.route(`${NATURE}**`, (route) => route.fulfill({ contentType: 'text/html', body: '<h1>The Shifting Field</h1>' }));

test('the birds over the lake are named, linked and follow the season', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await page.goto('/');
  await expect(visitors(page)).toHaveText('Here this week: Redwings and Fieldfares');
  await expect(visitors(page).getByRole('link', { name: 'Redwings' })).toHaveAttribute('href', 'https://www.rspb.org.uk/birds-and-wildlife/redwing');
  await page.getByRole('button', { name: 'Season' }).click();
  await expect(visitors(page)).toContainText('Here in spring: ');
  await expect(visitors(page)).toContainText('Swallows');
});

test('the homepage introduces each site', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Tools', 'Volvelle', 'Energy', 'The Shifting Field']) await expect(page.locator('.made').getByRole('link', { name })).toBeVisible();
});

test('the robin flies ahead to The Shifting Field, then the link is followed', async ({ page }) => {
  await standIn(page);
  await page.goto('/');
  await expect(page.locator('[data-lakeside]')).toHaveAttribute('data-robin', 'letter', { timeout: 20_000 });
  await field(page).scrollIntoViewIfNeeded();
  await field(page).click({ noWaitAfter: true });
  await expect(page.locator('[data-robin-leaving]')).toBeAttached({ timeout: 500 });
  await page.waitForURL(`${NATURE}#from=home`);
});

test('with reduced motion the link is followed at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await standIn(page);
  await page.goto('/');
  await expect(page.locator('[data-lakeside]')).toHaveAttribute('data-robin', 'letter', { timeout: 20_000 });
  await page.evaluate(() => new MutationObserver(() => { if (document.querySelector('[data-robin-leaving]')) sessionStorage.setItem('flew', 'yes'); }).observe(document.body, { childList: true }));
  await field(page).click();
  await page.waitForURL(`${NATURE}#from=home`);
  await page.goto('/');
  expect(await page.evaluate(() => sessionStorage.getItem('flew'))).toBeNull();
});

test('a page restored by the Back button gets its robin back', async ({ page }) => {
  await standIn(page);
  await page.goto('/');
  await expect(page.locator('[data-lakeside]')).toHaveAttribute('data-robin', 'letter', { timeout: 20_000 });
  // Keep the page, as the back/forward cache would: an empty answer leaves it in place.
  await page.route(`${NATURE}**`, (route) => route.fulfill({ status: 204 }));
  await field(page).click({ noWaitAfter: true });
  await expect(page.locator('[data-robin-leaving]')).toBeAttached();
  await page.waitForTimeout(900);
  await page.evaluate(() => { scrollTo(0, 0); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  await expect(page.locator('[data-robin-leaving]')).toHaveCount(0);
  await expect(page.locator('[data-lakeside-robin]')).toBeVisible({ timeout: 10_000 });
});
