import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Drawing the valley is real work on a shared machine; give it room without hiding a stall.
const settled = (page: Page) => expect(page.locator('[data-ready="settled"]')).toBeAttached({ timeout: 30_000 });
const clock = (page: Page) => page.locator('[data-lakeside-clock]');
const picture = (page: Page) => page.locator('[data-lakeside-land]').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', .8));
const errorsOn = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

test('the lakeside opens at the reader’s own hour and season', async ({ browser }) => {
  for (const [time, season, ink] of [['2026-07-01T12:00:00Z', 'Summer', '#1c1726'], ['2026-12-22T21:00:00Z', 'Winter', '#fffaf0']]) {
    const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4335', timezoneId: 'UTC', reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = errorsOn(page);
    await page.clock.setFixedTime(new Date(time));
    await page.goto('/');
    await expect(clock(page)).toHaveText(time.slice(11, 16));
    await expect(page.getByRole('button', { name: 'Season' })).toHaveText(season);
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--intro-ink'))).toBe(ink);
    expect(errors).toEqual([]);
    await context.close();
  }
});

test('moving the pointer never moves a paused scene, and motion can be resumed', async ({ page }) => {
  await page.goto('/');
  await settled(page);
  await page.getByRole('button', { name: 'Pause the scene' }).click();
  await page.waitForTimeout(100);
  const still = await picture(page);
  await page.mouse.move(80, 420);
  await page.mouse.move(1100, 420, { steps: 5 });
  await page.waitForTimeout(200);
  expect(await picture(page)).toBe(still);
  await page.getByRole('button', { name: 'Play the scene' }).click();
  await expect.poll(async () => await picture(page) === still).toBe(false);
});

test('reduced motion shows a complete still picture with the robin at rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await settled(page);
  await expect(page.locator('[data-lakeside]')).toHaveAttribute('data-robin', 'letter');
  await expect(page.locator('[data-lakeside-pause]')).toBeHidden();
  const box = (await page.locator('[data-lakeside-robin]').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await expect(page.locator('[data-lakeside]')).toHaveAttribute('data-robin', 'letter');
});

test('the robin lands on the headline and leaves when approached', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-lakeside]');
  await expect(scene).toHaveAttribute('data-robin', 'letter', { timeout: 20_000 });
  const box = (await page.locator('[data-lakeside-robin]').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(scene).toHaveAttribute('data-robin', 'flying');
  await page.mouse.move(5, 5);
  await expect(scene).not.toHaveAttribute('data-robin', 'flying', { timeout: 10_000 });
});

test('time, season and weather work from the keyboard and return to now', async ({ page }) => {
  const errors = errorsOn(page);
  await page.goto('/');
  const time = page.getByRole('slider', { name: 'Time of day' });
  const now = page.getByRole('button', { name: 'Return to the time now' });
  await expect(now).toBeHidden();
  await time.focus();
  await time.press('Home');
  await expect(clock(page)).toHaveText('00:00');
  await time.press('ArrowRight');
  await expect(time).toHaveAttribute('aria-valuetext', '00:01');
  for (const name of ['Season', 'Weather']) {
    const button = page.getByRole('button', { name });
    const first = await button.textContent();
    for (let i = 0; i < 4; i++) await button.press('Enter');
    await expect(button).toHaveText(first!);
  }
  await now.press('Enter');
  await expect(now).toBeHidden();
  await expect(time).toBeFocused();
  await expect(clock(page)).not.toHaveText(/^00:0[01]$/, { timeout: 10_000 });
  await settled(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('touch scrolls over the scene, and the page works without it', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4335', viewport: { width: 320, height: 640 }, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.scene-controls')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await page.locator('.intro').evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
  for (const control of await page.locator('.scene-controls :is(button, input)').all()) {
    const box = (await control.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
  await context.close();
  const plain = await browser.newContext({ baseURL: 'http://127.0.0.1:4335', javaScriptEnabled: false });
  const quiet = await plain.newPage();
  await quiet.goto('/');
  await expect(quiet.locator('.lakeside').first()).toBeHidden();
  await expect(quiet.locator('.scene-controls')).toBeHidden();
  await expect(quiet.getByRole('heading', { name: 'Selected writing' })).toBeVisible();
  await plain.close();
});
