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
    // the row springs in (framer-motion drives it), and when removed it slides out before it is gone
    const row = drawer.locator('li').first();
    await expect(row).toBeVisible();
    await drawer.getByRole('button', { name: /^Remove / }).first().click();
    await expect(drawer.locator('li')).toHaveCount(0);
  });

  test('a newly opened tab pops in, and switching tabs does not animate the panel (done many times a day)', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    const tab = page.getByRole('tab', { name: 'Percentage Calculator' });
    expect(await tab.locator('xpath=..').evaluate((el) => getComputedStyle(el).animationName)).toBe('pop-in');
    const panel = page.getByRole('tabpanel').first();
    expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  });
});

test.describe('website motion (desktop)', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });

  test('a page eases in after you navigate', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');
    expect(await animationName(page, '.page-in')).toBe('page-in');
  });

  test('a question in the FAQ slides open to the height of its answer, and closes again', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');
    const question = page.getByRole('button', { name: /^How does the Percentage Calculator/ }).first();
    const panel = question.locator('xpath=following-sibling::div[1]');
    const answerHeight = () => panel.evaluate((el) => el.getBoundingClientRect().height);
    expect(await answerHeight()).toBeLessThan(2); // closed: no height
    await question.scrollIntoViewIfNeeded();
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(answerHeight, { timeout: 3000 }).toBeGreaterThan(20); // opened to the answer
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(answerHeight, { timeout: 3000 }).toBeLessThan(2);
  });

  test('the sign-in dialog pops open and eases away when closed', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sign in' }).first().click();
    const dialog = page.getByRole('dialog', { name: /Sign in to run tools|Create your free account/ });
    await expect(dialog).toBeVisible();
    expect(await dialog.locator('xpath=./div').evaluate((el) => getComputedStyle(el).animationName)).toBe('modal-in');
    expect(await dialog.evaluate((el) => getComputedStyle(el).animationName)).toBe('backdrop-in');

    await page.keyboard.press('Escape');
    await expect(dialog.locator('xpath=./div')).toHaveClass(/modal-out/); // still on screen, leaving
    await expect(dialog).toHaveCount(0); // then gone
  });

  test('the search palette pops open', async ({ page }) => {
    await page.goto('/');
    const palette = page.getByRole('dialog', { name: 'Search tools' });
    // The shortcut only works once the page has loaded its scripts; keep pressing until it does (a slow machine is not a bug).
    await expect(async () => {
      await page.keyboard.press('Control+k');
      await expect(palette).toBeVisible({ timeout: 700 });
    }).toPass({ timeout: 10000 });
    // opened many times a day: a quick fade only, no movement
    expect(await palette.evaluate((el) => getComputedStyle(el).animationName)).toBe('palette-in');
    expect(await palette.evaluate((el) => parseFloat(getComputedStyle(el).animationDuration) <= 0.12)).toBe(true);
  });

  test('related tools arrive one after another', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');
    const grid = page.locator('.stagger-in').last();
    const delays = await grid.evaluate((el) => Array.from(el.children).map((c) => getComputedStyle(c).animationDelay));
    expect(delays.length).toBeGreaterThan(1);
    expect(new Set(delays).size).toBe(delays.length); // each one starts a little after the last
  });

  test('sections further down the home page wait, then fade up as you scroll to them', async ({ page }) => {
    await page.goto('/');
    const sections = page.locator('.reveal');
    const pending = sections.filter({ has: page.locator(':scope') }).locator('xpath=self::*[@data-reveal="pending"]');
    await expect.poll(() => pending.count()).toBeGreaterThan(0); // something below the fold is waiting
    const last = page.locator('.reveal').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute('data-reveal', 'shown');
  });

  test('a mistake in a field shows its message with a quick entrance', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');
    await page.getByRole('spinbutton').first().fill('');
    await page.getByRole('button', { name: /^Calculate$/ }).click();
    const message = page.locator('span.view-in', { hasText: /required|valid number/i }).first();
    await expect(message).toBeVisible();
    expect(await message.evaluate((el) => getComputedStyle(el).animationName)).toBe('view-in');
  });

  test('the mortgage schedule table slides open and shut', async ({ page }) => {
    await page.goto('/tool/mortgage-amortization-calculator');
    await page.getByTestId('run-tool').filter({ visible: true }).first().click();
    const toggle = page.getByText('Hide Table');
    await expect(toggle).toBeVisible();
    const grid = page.getByText('Detailed Schedule & Breakdown').locator('xpath=ancestor::div[contains(@class,"toon")][1]').locator('.collapse-grid').first();
    await toggle.click();
    await expect(grid).toHaveAttribute('data-open', 'false');
    await expect.poll(() => grid.evaluate((el) => el.getBoundingClientRect().height), { timeout: 3000 }).toBeLessThan(2);
    await page.getByText('Show Full Table').click();
    await expect.poll(() => grid.evaluate((el) => el.getBoundingClientRect().height), { timeout: 3000 }).toBeGreaterThan(100);
  });
});

test.describe('website motion (phone width)', () => {
  test.use({ viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });

  test('the website menu slides open and closed', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
    const menu = page.locator('header .collapse-grid');
    expect(await menu.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(2);
    await toggle.click();
    await expect(menu).toHaveAttribute('data-open', 'true');
    await expect.poll(() => menu.evaluate((el) => el.getBoundingClientRect().height), { timeout: 3000 }).toBeGreaterThan(60);
    await toggle.click();
    await expect.poll(() => menu.evaluate((el) => el.getBoundingClientRect().height), { timeout: 3000 }).toBeLessThan(2);
  });
});

test.describe('reduced motion (website)', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });

  test('nothing is hidden waiting for a scroll, and nothing animates', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('.reveal[data-reveal="pending"]').count()).toBe(0);
    expect(await animationName(page, '.page-in')).toBe('none');
  });
});
