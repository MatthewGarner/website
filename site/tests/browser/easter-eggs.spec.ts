import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('42 reveals the Guide without trapping the editor or changing the chosen paper', async ({ page }) => {
  await page.goto('/');
  await page.locator('.colophon > summary').click();
  const specimen = page.getByRole('textbox', { name: 'Your words' });
  const guide = page.getByRole('region', { name: 'The Guide, entry 42' });
  await page.getByRole('radio', { name: 'Ink', exact: true }).check();
  await specimen.fill('142');
  await expect(guide).not.toBeVisible();
  await specimen.fill('42');
  await expect(guide).toBeVisible();
  await expect(guide).toContainText('Mostly harmless.');
  await expect(page.locator('.specimen-caption')).toHaveText('The GuideEntry · 0042');
  await expect(specimen).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Ink', exact: true })).toBeChecked();
  await specimen.press('3');
  await expect(guide).not.toBeVisible();
  await specimen.fill('42');
  await page.getByRole('button', { name: 'Back to the specimen' }).click();
  await expect(specimen).toBeFocused();
  await expect(guide).not.toBeVisible();
  await expect(page.locator('.specimen-caption')).toHaveText('OswaldType specimen · 01');
  await specimen.fill('42');
  await page.getByRole('button', { name: 'Another phrase' }).click();
  await expect(guide).not.toBeVisible();
  await specimen.fill('42');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(guide).not.toBeVisible();
  await expect(specimen).toHaveValue('A little\nroom to think.');
});

test('the Guide fits a narrow phone in both themes with reduced motion', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/404.html');
    await page.locator('.colophon > summary').tap();
    await page.getByRole('textbox', { name: 'Your words' }).fill('42');
    await expect(page.getByRole('region', { name: 'The Guide, entry 42' })).toBeVisible();
    expect(await page.locator('.type-sheet').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect((await new AxeBuilder({ page }).include('.type-sheet').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
    await page.locator('.type-sheet').screenshot({ path: testInfo.outputPath(`guide-${colorScheme}.png`) });
  }
  await context.close();
});
