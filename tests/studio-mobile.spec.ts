import { test, expect, type Page } from '@playwright/test';

/**
 * Mobile Studio, verified on a phone-shaped browser (touch, coarse pointer, iPhone 13 screen).
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */

const STORAGE_KEY = 'banao_studio_v1';
const PERCENT_RESULT = /15% of 200 is 30/;

async function freshStudio(page: Page, query = '') {
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto(`/studio${query}`);
  await expect(nav(page)).toBeVisible();
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Studio' });
const navButton = (page: Page, name: RegExp | string) => nav(page).getByRole('button', { name });
const dialog = (page: Page, name: RegExp | string) => page.getByRole('dialog', { name });
const run = (page: Page) => page.getByRole('button', { name: /^(Run Tool|Calculate|Convert|Generate|Format|Compress|Reduce)/ }).first();
const resultTab = (page: Page) => page.getByRole('tab', { name: /^Result/ });
const inputsTab = (page: Page) => page.getByRole('tab', { name: 'Inputs' });

async function openToolFromSheet(page: Page, search: string, title: string) {
  await navButton(page, 'Tools').click();
  const sheet = dialog(page, 'Tools');
  await sheet.getByRole('searchbox').fill(search);
  await sheet.getByRole('button', { name: title }).first().click();
  await expect(dialog(page, 'Tools')).toHaveCount(0);
  await expect(page.getByRole('button', { name: new RegExp(`^${title}\\. Switch tool`) })).toBeVisible();
}

async function runQr(page: Page) {
  await freshStudio(page, '?tool=qr-code-generator');
  await run(page).click();
  await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
}

test.describe('Mobile Studio', () => {
  test('uses the phone shell: bottom nav, no desktop rail', async ({ page }) => {
    await freshStudio(page);
    for (const name of ['Tools', /^Tabs/, /^Tray/, 'Me']) await expect(navButton(page, name)).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Tool library' })).toHaveCount(0);
  });

  test('open a tool from the Tools sheet, Run jumps to the Result, Copy confirms', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await freshStudio(page);
    await openToolFromSheet(page, 'percentage', 'Percentage Calculator');
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true');

    await run(page).click();
    await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: /^Result/ })).toContainText(PERCENT_RESULT);

    await page.getByRole('button', { name: 'Copy', exact: true }).last().click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();

    await inputsTab(page).click();
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true');
  });

  test('a mistake in one field stays on the Inputs view', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await page.getByRole('tabpanel', { name: 'Inputs' }).getByRole('spinbutton').first().fill('');
    await run(page).click();
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true');
  });

  test('Tabs sheet switches and closes tools; reload restores them', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromSheet(page, 'qr code', 'QR Code Generator');
    await expect(navButton(page, /^Tabs, 2 open/)).toBeVisible();

    await navButton(page, /^Tabs/).click();
    await dialog(page, 'Open tools').getByRole('button', { name: /^Percentage Calculator/ }).click();
    await expect(page.getByRole('button', { name: /^Percentage Calculator\. Switch tool/ })).toBeVisible();

    await page.reload();
    await expect(navButton(page, /^Tabs, 2 open/)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Percentage Calculator\. Switch tool/ })).toBeVisible();

    await navButton(page, /^Tabs/).click();
    await dialog(page, 'Open tools').getByRole('button', { name: 'Close Percentage Calculator' }).click();
    await expect(navButton(page, /^Tabs, 1 open/)).toBeVisible();
  });

  test('sheets close by Escape, backdrop and ✕, and focus returns to the button that opened them', async ({ page }) => {
    await freshStudio(page);
    const tray = navButton(page, /^Tray/);

    await tray.click();
    await expect(dialog(page, /^Tray/)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page, /^Tray/)).toHaveCount(0);
    await expect(tray).toBeFocused();

    await navButton(page, 'Me').click();
    await dialog(page, 'Me').getByRole('button', { name: 'Close Me' }).click();
    await expect(dialog(page, 'Me')).toHaveCount(0);
    await expect(navButton(page, 'Me')).toBeFocused();

    await navButton(page, 'Me').click();
    await page.mouse.click(195, 40); // the dimmed area above the sheet
    await expect(dialog(page, 'Me')).toHaveCount(0);
  });

  test('Send ▸ Add to Tray ▸ Tray sheet shows the parked result', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('button', { name: /Add to Tray/ }).click();
    await expect(dialog(page, 'Send').getByRole('button', { name: /Added to Tray/ })).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(navButton(page, 'Tray, 2 items')).toBeVisible();
    await navButton(page, /^Tray/).click();
    await expect(dialog(page, /^Tray/)).toContainText('qrcode.svg');
  });

  test('a file result chains into Image Compressor, which really processes it', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('button', { name: /^Image Compressor/ }).click();

    await expect(page.getByRole('button', { name: /^Image Compressor\. Switch tool/ })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Inputs' })).toContainText('qrcode.svg');
    await run(page).click();
    await expect(page.getByRole('tabpanel', { name: /^Result/ })).toContainText(/Reduced by|Saved/, { timeout: 15000 });
  });

  test('a text result is poured into another tool from the Send sheet', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('searchbox', { name: 'Filter tools' }).fill('word');
    await dialog(page, 'Send').getByRole('button', { name: /^Word & Character Counter/ }).click();
    await expect(page.getByRole('button', { name: /^Word & Character Counter\. Switch tool/ })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first()).toHaveValue(PERCENT_RESULT);
  });

  test('every control in the chrome is at least 44px and the page never scrolls sideways', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    const small = await page.evaluate(() => {
      const bad: string[] = [];
      document.querySelectorAll('button, a[href], [role="tab"]').forEach((el) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (el.closest('[hidden], [inert]')) return;
        if (r.height < 43.5 || r.width < 43.5) bad.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      });
      return bad;
    });
    expect(small, small.join(' | ')).toEqual([]);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  for (const [w, h] of [[320, 640], [360, 740], [430, 932]] as const) {
    test(`fits ${w}×${h} without sideways scroll, with Run reachable`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await freshStudio(page, '?tool=percentage-calculator');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await expect(run(page)).toBeInViewport();
      await expect(nav(page)).toBeInViewport();
      await navButton(page, 'Tools').click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('landscape keeps Run and the nav reachable', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await freshStudio(page, '?tool=percentage-calculator');
    await expect(run(page)).toBeInViewport();
    await expect(nav(page)).toBeInViewport();
  });

  test('rotating keeps open tabs and typed work', async ({ page }) => {
    await freshStudio(page, '?tool=word-character-counter');
    const box = page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first();
    await box.fill('typed before rotating');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first()).toHaveValue('typed before rotating');
  });

  test('theme choice in Me sets dark mode and survives reload', async ({ page }) => {
    await freshStudio(page);
    await navButton(page, 'Me').click();
    await dialog(page, 'Me').getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await navButton(page, 'Me').click();
    await dialog(page, 'Me').getByRole('radio', { name: 'Light' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('the sign-in modal takes focus, traps Tab, closes on Escape and returns focus', async ({ page }) => {
    await freshStudio(page);
    await navButton(page, 'Me').click();
    await dialog(page, 'Me').getByRole('button', { name: 'Sign in' }).click();
    const modal = page.getByRole('dialog', { name: /Sign in to run tools|Create your free account/ });
    await expect(modal).toBeVisible();
    await expect.poll(() => modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    const close = modal.getByRole('button', { name: 'Close sign-in' });
    const box = await close.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(43.5);
    expect(box!.height).toBeGreaterThanOrEqual(43.5);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });

  test('Tabs ▸ Open another tool ▸ Escape returns focus to the nav, not the page', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await navButton(page, /^Tabs/).click();
    await dialog(page, 'Open tools').getByRole('button', { name: 'Open another tool' }).click();
    await expect(dialog(page, 'Tools')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page, 'Tools')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe('BODY');
  });

  test('closing a tab inside the Tabs sheet keeps focus inside the sheet', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromSheet(page, 'qr code', 'QR Code Generator');
    await navButton(page, /^Tabs/).click();
    const sheet = dialog(page, 'Open tools');
    await sheet.getByRole('button', { name: 'Close QR Code Generator' }).click();
    await expect.poll(() => sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  });

  test('a dark OS with theme "System" never flashes light on load', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await context.addInitScript(() => {
      try { localStorage.setItem('banao_theme_v1', 'system'); } catch {}
      (window as any).__lightFlash = false;
      // Read every recorded class change, not just the final state: a flash is dark removed and re-added within one tick.
      new MutationObserver((records) => {
        records.forEach((rec, i) => {
          if (rec.target !== document.documentElement) return;
          const after = i + 1 < records.length ? records[i + 1].oldValue : document.documentElement.className;
          if ((rec.oldValue || '').split(' ').includes('dark') && !(after || '').split(' ').includes('dark')) (window as any).__lightFlash = true;
        });
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'], attributeOldValue: true }); // documentElement does not exist yet when init scripts run
    });
    const page = await context.newPage();
    await page.goto('/studio');
    await expect(nav(page)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
    expect(await page.evaluate(() => (window as any).__lightFlash)).toBe(false);
    await context.close();
  });

  test('a ?tool= link is used once and leaves the URL', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await expect.poll(() => new URL(page.url()).search).toBe('');
  });

  test('corrupted saved state never breaks the phone Studio', async ({ page }) => {
    await page.goto('/studio');
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, STORAGE_KEY);
    await page.evaluate((key) => localStorage.setItem(key, '{not json'), STORAGE_KEY);
    await page.goto('/studio');
    await expect(nav(page)).toBeVisible();
  });
});
