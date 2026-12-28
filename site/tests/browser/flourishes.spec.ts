import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const phone = { viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true };
const accessible = async (page: Page, part: string) =>
  expect((await new AxeBuilder({ page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
const toFoot = (page: Page) => page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
const train = (page: Page) => page.locator('[data-viaduct-train]');
/** The mist's opacity over a point in the valley, from 0 to 255. */
const mistAt = (page: Page, x: number, y: number) => page.locator('[data-mist]').evaluate((el, [x, y]) => {
  const canvas = el as HTMLCanvasElement;
  return canvas.getContext('2d')!.getImageData(Math.floor(canvas.width * x), Math.floor(canvas.height * y), 1, 1).data[3];
}, [x, y]);

test('a train crosses when the reader reaches the foot of a page, then rests', async ({ page }) => {
  await page.goto('/the-gardening-metaphor');
  await page.setViewportSize({ width: 1000, height: 500 });
  await expect(train(page)).not.toHaveAttribute('data-running');
  await toFoot(page);
  await expect(train(page)).toHaveAttribute('data-running');
  const crossings = () => train(page).evaluate((el) => el.getAnimations().map((animation) => (animation.effect as KeyframeEffect).getKeyframes()[0].transform));
  expect((await crossings())[0]).toContain('scaleX(1)');
  await train(page).evaluate((el) => el.getAnimations()[0].finish());
  await expect(train(page)).not.toHaveAttribute('data-running');
  // Clicking calls the return service.
  await page.locator('[data-viaduct]').click();
  expect((await crossings())[0]).toContain('scaleX(-1)');
  // Changing the appearance repaints the scene without stopping the train.
  const before = await page.locator('[data-viaduct-land]').evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await expect.poll(() => page.locator('[data-viaduct-land]').evaluate((el) => (el as HTMLCanvasElement).toDataURL())).not.toBe(before);
  await expect(train(page)).toHaveAttribute('data-running');
});

test('the viaduct keeps the seasons, and the train wears lights at the end of December', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  const painted = (name: string) => page.locator(`[data-viaduct-${name}]`).evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  const visit = async (day: string) => {
    await page.clock.setFixedTime(new Date(`${day}T12:00:00`));
    await page.goto('/about');
    await toFoot(page);
    await expect(train(page)).toHaveAttribute('data-running');
    return { land: await painted('land'), train: await painted('train'), falling: await page.locator('[data-viaduct-air]').evaluate((el) => (el as HTMLCanvasElement).width > 0) };
  };
  const spring = await visit('2027-04-10'), summer = await visit('2027-07-10'), autumn = await visit('2027-10-10');
  const winter = await visit('2027-12-17'), festive = await visit('2027-12-18'), january = await visit('2028-01-01');
  expect(new Set([spring, summer, autumn, winter].map(({ land }) => land)).size).toBe(4);
  expect([spring, summer, autumn, winter].map(({ falling }) => falling)).toEqual([true, false, true, true]);
  expect(festive.land).toBe(winter.land);
  expect(festive.train).not.toBe(winter.train);
  expect(january.train).toBe(winter.train);
  // The snow stops with the train.
  await train(page).evaluate((el) => el.getAnimations()[0].finish());
  await expect.poll(() => page.locator('[data-viaduct-air]').evaluate((el) => (el as HTMLCanvasElement).width)).toBe(0);
});

test('the viaduct reaches the bottom of short pages and never widens a phone', async ({ browser, baseURL }) => {
  const tall = await browser.newPage({ baseURL, viewport: { width: 1200, height: 1800 } });
  await tall.goto('/about');
  expect(await tall.locator('[data-viaduct]').evaluate((el) => Math.round(el.getBoundingClientRect().bottom))).toBe(1800);
  await tall.close();
  const context = await browser.newContext({ baseURL, ...phone, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const path of ['/', '/writing', '/bookshelf', '/drifting']) {
    await page.goto(path);
    await toFoot(page);
    // With reduced motion the train stands on the viaduct.
    await expect(train(page)).toHaveAttribute('data-running');
    expect(await train(page).evaluate((el) => el.getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await context.close();
});

test('mist hides the way home until it is wiped, and creeps back', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.locator('[data-viaduct]')).toHaveCount(0);
  expect(await mistAt(page, .3, .7)).toBeGreaterThan(150);
  const box = (await page.locator('[data-valley]').boundingBox())!;
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .7);
  await page.mouse.move(box.x + box.width * .35, box.y + box.height * .7, { steps: 8 });
  await expect.poll(() => mistAt(page, .3, .7)).toBeLessThan(40);
  await page.mouse.move(box.x + box.width * .9, box.y + box.height * .1);
  await expect.poll(() => mistAt(page, .3, .7), { timeout: 25_000 }).toBeGreaterThan(80);
});

/** Drags a real finger up the screen, so the browser decides between scrolling and wiping. */
async function swipeUp(page: Page, x: number, from: number, to: number) {
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: from }] });
  for (let step = 1; step <= 12; step++) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: from + (to - from) * step / 12 }] });
    await page.waitForTimeout(16);
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
}

test('a finger wipes the mist up and down without scrolling the page', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can send real touch gestures');
  for (const viewport of [{ width: 390, height: 664 }, { width: 375, height: 553 }]) {
    const context = await browser.newContext({ baseURL, ...phone, viewport });
    const page = await context.newPage();
    await page.goto('/404.html');
    const box = (await page.locator('[data-valley]').boundingBox())!;
    const y = (share: number) => box.y + box.height * share;
    // The page has somewhere to scroll to, or staying still would prove nothing.
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(40);
    await swipeUp(page, box.width * .25, y(.8), y(.4));
    expect(await page.evaluate(() => scrollY)).toBe(0);
    for (const share of [.75, .6, .45]) expect(await mistAt(page, .25, share)).toBeLessThan(60);
    // The band outside the mist still moves the page.
    await swipeUp(page, viewport.width / 2, box.y - 10, 5);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(20);
    await context.close();
  }
});

test('where the mist fills a phone on its side, a finger can still scroll past it', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can send real touch gestures');
  const context = await browser.newContext({ baseURL, ...phone, viewport: { width: 844, height: 340 } });
  const page = await context.newPage();
  await page.goto('/404.html');
  await swipeUp(page, 200, 300, 100);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await context.close();
});

test('left alone, the mist lifts around a working signpost', async ({ page }) => {
  await page.goto('/404.html');
  await expect.poll(() => mistAt(page, .62, .75), { timeout: 20_000 }).toBeLessThan(10);
  await page.getByRole('navigation', { name: 'Ways back' }).getByRole('link', { name: 'Writing' }).click();
  await expect(page).toHaveURL(/\/writing\/?$/);
});

test('keyboard focus finds the signpost through the mist', async ({ page }) => {
  await page.goto('/404.html');
  const home = page.getByRole('navigation', { name: 'Ways back' }).getByRole('link', { name: 'Home' });
  await home.focus();
  expect(await mistAt(page, .62, .75)).toBeLessThan(10);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/');
});

test('the misty page fits a narrow phone in both themes with reduced motion', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, ...phone, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/404.html');
    await expect(page.getByRole('heading', { name: 'Lost in the mist.' })).toBeVisible();
    for (const link of await page.getByRole('navigation', { name: 'Ways back' }).getByRole('link').all()) {
      const box = (await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await accessible(page, 'main');
    await page.locator('main').screenshot({ path: testInfo.outputPath(`mist-${colorScheme}.png`) });
  }
  await context.close();
});

test('without JavaScript the 404 is a clear view with its links', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/404.html');
  await page.getByRole('navigation', { name: 'Ways back' }).getByRole('link', { name: 'Writing' }).click();
  await expect(page).toHaveURL(/\/writing\/?$/);
  // No empty band where the train would be.
  await expect(page.locator('[data-viaduct]')).not.toBeVisible();
  await context.close();
});

test('a title invents statistics while keeping its real name', async ({ page }) => {
  await page.goto('/pet-peeves-1');
  const real = '97.3% of {people like you} do this';
  const title = page.getByRole('heading', { level: 1, name: real });
  await expect(title).toHaveText(real);
  const button = page.getByRole('button', { name: 'Another statistic' });
  await button.press('Enter');
  await expect(title).toHaveText(/^\d\d\.\d% of \{gardeners\} do this$/);
  await expect(page.locator('[data-title-status]')).toHaveText(/\{gardeners\}/);
  await button.click();
  await expect(title).toHaveText(/\{people called Keith\}/);
  await accessible(page, 'main');
});

test('Drifting wanders off once and stays put when given a direction', async ({ page }) => {
  await page.goto('/drifting');
  const title = page.getByRole('heading', { level: 1, name: 'Drifting' });
  await expect(title).toHaveAttribute('data-adrift');
  await page.getByRole('button', { name: 'Give it a direction' }).click();
  await expect(title).not.toHaveAttribute('data-adrift');
  await expect(page.getByRole('button', { name: 'Let it drift' })).toBeVisible();
  await expect.poll(() => page.locator('.title-letter').evaluateAll((letters) => letters.every((el) => getComputedStyle(el).transform === 'none'))).toBe(true);
  await page.waitForTimeout(2500);
  await expect(title).not.toHaveAttribute('data-adrift');
});

test('titles keep still with reduced motion', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, ...phone, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/drifting');
  await expect(page.locator('[data-title-play]')).not.toBeVisible();
  await page.waitForTimeout(2300);
  await expect(page.getByRole('heading', { level: 1, name: 'Drifting' })).not.toHaveAttribute('data-adrift');
  await page.goto('/pet-peeves-1');
  await page.getByRole('button', { name: 'Another statistic' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\{gardeners\}/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await context.close();
});
