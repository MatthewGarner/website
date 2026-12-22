import { expect, test, type Page } from '@playwright/test';

const count = (page: Page) => page.locator('[data-count]');
async function kickResting(page: Page) {
  const pitch = page.locator('[data-pitch]');
  await pitch.scrollIntoViewIfNeeded();
  const box = (await pitch.boundingBox())!;
  await pitch.click({ position: { x: box.width * .62, y: box.height - 84 } });
}

test('a tapped ball counts, drops, and leaves the best score behind', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/now');
  await expect(page.locator('[data-best]')).toHaveText('Tap the ball to keep it up');
  await page.locator('[data-pitch]').click({ position: { x: 10, y: 200 } });
  await expect(count(page)).toHaveText('0');
  await kickResting(page);
  await expect(count(page)).toHaveText('1');
  await expect(page.locator('[data-result]')).toHaveText('You kept it up once. Your best is 1.');
  await page.reload();
  await expect(page.locator('[data-best]')).toHaveText('Your best is 1');
});

test('the keyboard can keep the ball up, with reduced motion too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/now');
  const kick = page.getByRole('button', { name: 'Kick it' });
  await kick.focus();
  await expect.poll(async () => {
    await page.keyboard.press('Enter');
    return Number(await count(page).textContent());
  }, { intervals: [100] }).toBeGreaterThanOrEqual(3);
});

test('the pitch fits a small phone, and the game is left out of print', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/now');
  await expect(page.locator('[data-keepy-uppy]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-keepy-uppy]')).toBeHidden();
});

test('there is no dead game without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/now');
  await expect(page.locator('[data-keepy-uppy]')).toBeHidden();
  await context.close();
});
