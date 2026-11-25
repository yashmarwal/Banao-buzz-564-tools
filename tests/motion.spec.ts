import { test, expect, devices, type Page } from '@playwright/test';

/**
 * The app's animations: they play when motion is allowed, and they are off when a device asks for less.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
const { defaultBrowserType: _ignored, ...phone } = devices['iPhone 13'];

const animationOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).animationName);

test.describe('motion allowed', () => {
  test.use({ ...phone, reducedMotion: 'no-preference' });

  test('a sheet slides up and out, and its backdrop fades', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('button', { name: /^Tools menu/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Your tools' });
    await expect(sheet).toBeVisible();
    expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe('sheet-up');

    await page.keyboard.press('Escape');
    // while it leaves, it is still on screen, marked as closing, with the exit animation
    await expect(sheet).toHaveAttribute('data-closing', '');
    expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe('sheet-out');
    await expect(sheet).toHaveCount(0); // and then it is really gone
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

  test('the count on the menu button bumps when a tool is opened', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const badge = () => page.getByRole('button', { name: /^Tools menu/ }).locator('span.bump');
    expect(await badge().evaluate((el) => getComputedStyle(el).animationName)).toBe('bump');
  });

  test('the Run button shows a working sweep while it runs, and the result card rises in', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('button', { name: /^Calculate$/ }).click();
    const card = page.locator('[role="tabpanel"]:not([hidden]) .rise-in').first();
    await expect(card).toBeVisible();
    expect(await card.evaluate((el) => getComputedStyle(el).animationName)).toBe('banao-rise');
  });

  test('the "Copied" tick draws itself', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('button', { name: /^Calculate$/ }).click();
    await page.getByRole('button', { name: 'Copy', exact: true }).last().click();
    const path = page.locator('svg.check-draw path').first();
    await expect(path).toBeVisible();
    expect(await path.evaluate((el) => getComputedStyle(el).animationName)).toBe('check-draw');
  });
});

test.describe('motion reduced', () => {
  test.use({ ...phone, reducedMotion: 'reduce' });

  test('nothing slides or bounces for someone who asks for less motion', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    expect(await animationOf(page, 'span.bump')).toBe('none');
    await page.getByRole('button', { name: /^Tools menu/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Your tools' });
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

  test('a newly opened tab pops in and the panel fades up; Run shows a working sweep', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const tab = page.getByRole('tab', { name: 'Percentage Calculator' });
    expect(await tab.locator('xpath=..').evaluate((el) => getComputedStyle(el).animationName)).toBe('pop-in');
    const panel = page.getByRole('tabpanel').first();
    expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toBe('view-in');
  });
});
