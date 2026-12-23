import { test, expect, type Page } from '@playwright/test';
import { bookArtNames } from '../../src/lib/book-art';

const pixels = (page: Page, art: string) => page.locator(`canvas[data-book-art="${art}"]`).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
const turn = (page: Page, art: string) => page.locator('.book-volume', { has: page.locator(`[data-book-art="${art}"]`) })
  .evaluate(el => parseFloat((el as HTMLElement).style.getPropertyValue('--turn') || '0'));
const jacket = (page: Page, art: string) => page.locator('.book-jacket', { has: page.locator(`[data-book-art="${art}"]`) });

test('every illustrated cover draws and moves under the site policy, and pausing stills them', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  await page.goto('/bookshelf');
  await expect(page.locator('canvas[data-drawn]')).toHaveCount(bookArtNames.length);
  for (const art of bookArtNames) {
    await jacket(page, art).scrollIntoViewIfNeeded();
    const before = await pixels(page, art);
    await expect.poll(async () => await pixels(page, art) !== before).toBe(true);
  }
  await page.getByRole('button', { name: 'Pause covers' }).click();
  await expect(page.getByRole('button', { name: 'Play covers' })).toBeVisible();
  // Let the frame already requested when the button was pressed finish.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const still = await pixels(page, 'smiley');
  await page.waitForTimeout(250);
  expect(await pixels(page, 'smiley')).toBe(still);
  expect(problems).toEqual([]);
});

test('a cover turns towards the pointer without moving the page, then settles', async ({ page }) => {
  await page.goto('/bookshelf');
  const target = jacket(page, 'mistborn');
  // Clear of the scroll reveal, which moves entries near the fold.
  await target.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width * .9, box.y + box.height / 2);
  await expect.poll(() => turn(page, 'mistborn')).toBeGreaterThan(12);
  await page.mouse.move(box.x + box.width * .1, box.y + box.height / 2);
  await expect.poll(() => turn(page, 'mistborn')).toBeLessThan(-12);
  expect(await target.boundingBox()).toEqual(box);
  await page.mouse.move(2, 2);
  await expect.poll(() => turn(page, 'mistborn')).toBe(0);
  await page.getByRole('link', { name: /Illustrated mistborn/ }).focus();
  await expect.poll(() => target.locator('.book-volume').evaluate(el => Number((el as HTMLElement).style.getPropertyValue('--near')))).toBe(1);
});

test('a still cover waits for its real size before it counts as drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Hold back the first measurement, which can arrive after the page's own script has finished.
  await page.addInitScript(() => {
    const Native = ResizeObserver;
    window.ResizeObserver = class extends Native {
      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => { setTimeout(() => callback(entries, observer), 1500); });
      }
    };
  });
  await page.goto('/bookshelf');
  await expect(page.locator('canvas[data-book-art]')).toHaveCount(bookArtNames.length);
  expect(await page.locator('canvas[data-drawn]').count()).toBe(0);
  await expect(page.locator('canvas[data-drawn]')).toHaveCount(bookArtNames.length);
});

test('reduced motion shows complete, still covers and no pause control', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/bookshelf');
  await expect(page.locator('canvas[data-drawn]')).toHaveCount(bookArtNames.length);
  await expect(page.locator('[data-covers-toggle]')).toBeHidden();
  const still = await pixels(page, 'expanse');
  await jacket(page, 'expanse').hover();
  await page.waitForTimeout(250);
  expect(await pixels(page, 'expanse')).toBe(still);
  expect(await turn(page, 'expanse')).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.getByRole('button', { name: 'Pause covers' })).toBeVisible();
  await expect.poll(async () => await pixels(page, 'expanse') !== still).toBe(true);
});
