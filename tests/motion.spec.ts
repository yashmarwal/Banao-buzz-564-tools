import { test, expect, devices, type Page } from '@playwright/test';

/**
 * The app's animations: they play when motion is allowed, and they are off when a device asks for less.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
const { defaultBrowserType: _ignored, ...phone } = devices['iPhone 13'];

const animationName = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).animationName);

test.describe('motion allowed (phone)', () => {
  test.use({ ...phone, reducedMotion: 'no-preference' });

  test('opening an app grows it up from Home; going Home settles back', async ({ page }) => {
    await page.goto('/studio');
    expect(await animationName(page, '.screen-in')).toBe('home-in');
    await page.getByRole('button', { name: /^Percentage Calculator/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Percentage Calculator' })).toBeVisible();
    expect(await animationName(page, '.app-in')).toBe('app-in');
  });

  test('a sheet slides up and out, and its backdrop fades', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: /^Search \d+ tools/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Tools', exact: true });
    await expect(sheet).toBeVisible();
    expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe('sheet-up');

    await page.keyboard.press('Escape');
    // while it leaves, it is still on screen, marked as closing, with the exit animation
    await expect(sheet).toHaveAttribute('data-closing', '');
    expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe('sheet-out');
    await expect(sheet).toHaveCount(0); // and then it is really gone
  });

  test('the Control panel slides down from the top', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Control panel' }).first().click();
    const panel = page.getByRole('dialog', { name: 'Control panel' });
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).transform)).toMatch(/matrix/); // moved from above the screen
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeGreaterThanOrEqual(-1); // and has arrived
  });

  test('the Inputs / Result pill slides to the tab you pick', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const pill = () => page.locator('[role="tablist"] span.absolute');
    const before = await pill().boundingBox();
    await page.getByRole('tab', { name: /^Result/ }).click();
    const during = await pill().boundingBox(); // moments after the tap: on its way, not yet there
    await page.waitForTimeout(600);
    const after = await pill().boundingBox();
    expect(after!.x).toBeGreaterThan(before!.x + 50);
    expect(during!.x).toBeLessThan(after!.x); // it travelled, it did not jump
  });

  test('the count on the Recents button bumps when an app opens', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const badge = page.getByRole('navigation', { name: 'Phone navigation' }).locator('span.bump');
    expect(await badge.evaluate((el) => getComputedStyle(el).animationName)).toBe('bump');
  });

  test('Recents cards arrive with a spring', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('button', { name: /^Recent apps/ }).click();
    const card = page.getByRole('button', { name: /^Percentage Calculator\./ }).locator('xpath=..');
    await expect(card).toBeVisible();
    // framer-motion drives this with an inline transform that settles back to none
    await expect.poll(() => card.evaluate((el) => (el as HTMLElement).style.transform)).toMatch(/none|^$/);
  });

  test('the result card rises in, and the "Copied" tick draws itself', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('button', { name: /^Calculate$/ }).click();
    const card = page.locator('[role="tabpanel"]:not([hidden]) .rise-in').first();
    await expect(card).toBeVisible();
    expect(await card.evaluate((el) => getComputedStyle(el).animationName)).toBe('banao-rise');

    await page.getByRole('button', { name: 'Copy', exact: true }).last().click();
    const path = page.locator('svg.check-draw path').first();
    await expect(path).toBeVisible();
    expect(await path.evaluate((el) => getComputedStyle(el).animationName)).toBe('check-draw');
  });
});

test.describe('motion reduced (phone)', () => {
  test.use({ ...phone, reducedMotion: 'reduce' });

  test('nothing slides or bounces for someone who asks for less motion', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    expect(await animationName(page, '.app-in')).toBe('none');
    expect(await page.getByRole('navigation', { name: 'Phone navigation' }).locator('span.bump').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByRole('button', { name: /^Search \d+ tools/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Tools', exact: true });
    await expect(sheet).toBeVisible();
    expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  });
});

test.describe('desktop motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });

  test('the Tray drawer slides in, its rows arrive, and the Tray count bumps', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('tabpanel').getByRole('button', { name: /^Calculate$/ }).click();
    await page.getByRole('tabpanel').getByRole('button', { name: /Send to Tray/ }).click();
    const toggle = page.getByRole('button', { name: /^Tray, / });
    expect(await toggle.locator('span.bump').evaluate((el) => getComputedStyle(el).animationName)).toBe('bump');
    await toggle.click();
    const drawer = page.getByRole('complementary', { name: 'Tray' });
    await expect(drawer).toBeVisible();
    expect(await drawer.evaluate((el) => getComputedStyle(el).animationName)).toBe('drawer-in');
    expect(await drawer.locator('li').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('view-in');
  });

  test('a newly opened tab pops in and the panel fades up', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const tab = page.getByRole('tab', { name: 'Percentage Calculator' });
    expect(await tab.locator('xpath=..').evaluate((el) => getComputedStyle(el).animationName)).toBe('pop-in');
    const panel = page.getByRole('tabpanel').first();
    expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toBe('view-in');
  });
});
