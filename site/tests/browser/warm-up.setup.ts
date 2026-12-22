import { test, expect } from '@playwright/test';

// On a new machine, WebKit's software graphics driver freezes the page for several seconds while
// it compiles the homepage scene. It keeps the result on disk, so pay that once, before timed tests.
test('the homepage scene is compiled', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await expect(page.locator('[data-ready="settled"]')).toBeAttached({ timeout: 45_000 });
});
