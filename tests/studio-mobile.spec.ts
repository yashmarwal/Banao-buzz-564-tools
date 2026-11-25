import { test, expect, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

/**
 * Mobile Studio, verified on a phone-shaped browser (touch, coarse pointer, iPhone 13 screen).
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */

const STORAGE_KEY = 'banao_studio_v1';
const PERCENT_RESULT = /15% of 200 is 30/;

const menu = (page: Page) => page.getByRole('button', { name: /^Tools menu/ });
const dialog = (page: Page, name: RegExp | string) => page.getByRole('dialog', typeof name === 'string' ? { name, exact: true } : { name });
const switcher = (page: Page) => dialog(page, 'Your tools');
const run = (page: Page) => page.getByRole('button', { name: /^(Run Tool|Calculate|Convert|Generate|Format|Compress|Reduce|Merge)/ }).first();
const resultTab = (page: Page) => page.getByRole('tab', { name: /^Result/ });
const inputsTab = (page: Page) => page.getByRole('tab', { name: 'Inputs' });
const heading = (page: Page, title: string) => page.getByRole('heading', { level: 1, name: title });

async function freshStudio(page: Page, query = '') {
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto(`/studio${query}`);
  await expect(menu(page)).toBeVisible();
}

async function openMenu(page: Page) {
  await menu(page).click();
  await expect(switcher(page)).toBeVisible();
}

async function openToolFromMenu(page: Page, search: string, title: string) {
  await openMenu(page);
  await switcher(page).getByRole('button', { name: 'Find a tool' }).click();
  const sheet = dialog(page, 'Tools');
  await sheet.getByRole('searchbox').fill(search);
  await sheet.getByRole('button', { name: title }).first().click();
  await expect(dialog(page, 'Tools')).toHaveCount(0);
  await expect(heading(page, title)).toBeVisible();
}

async function runQr(page: Page) {
  await freshStudio(page, '?tool=qr-code-generator');
  await run(page).click();
  await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
}

test.describe('Mobile Studio', () => {
  test('uses the phone shell: one menu button, no bottom nav, no desktop rail', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await expect(menu(page)).toHaveAccessibleName('Tools menu, 1 tool open');
    await expect(page.getByRole('navigation', { name: 'Studio' })).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Tool library' })).toHaveCount(0);
  });

  test('open a tool from the menu, Run jumps to the Result, Copy confirms', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await freshStudio(page);
    await openToolFromMenu(page, 'percentage', 'Percentage Calculator');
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

  test('the menu shows open tools as cards: switch by tapping, close with ✕, and it survives a reload', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromMenu(page, 'qr code', 'QR Code Generator');
    await expect(menu(page)).toHaveAccessibleName('Tools menu, 2 tools open');

    await openMenu(page);
    const cards = switcher(page).getByRole('region', { name: 'Open tools' });
    await expect(cards.getByRole('button', { name: /^QR Code Generator/ })).toHaveAttribute('aria-current', 'true');
    await cards.getByRole('button', { name: /^Percentage Calculator/ }).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();

    await page.reload();
    await expect(menu(page)).toHaveAccessibleName('Tools menu, 2 tools open');
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();

    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Close Percentage Calculator' }).click();
    await switcher(page).getByRole('button', { name: 'Close Your tools' }).click();
    await expect(menu(page)).toHaveAccessibleName('Tools menu, 1 tool open');
  });

  test('recently used tools are one tap away in the menu', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromMenu(page, 'qr code', 'QR Code Generator');
    // close it: it is now "recent", not open
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Close QR Code Generator' }).click();
    const recent = switcher(page).getByRole('region', { name: 'Recent tools' });
    await expect(recent.getByRole('button', { name: /QR Code Generator/ })).toBeVisible();
    await recent.getByRole('button', { name: /QR Code Generator/ }).click();
    await expect(heading(page, 'QR Code Generator')).toBeVisible();
  });

  test('sheets close by Escape, backdrop and ✕, and focus returns to the menu button', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');

    await openMenu(page);
    await page.keyboard.press('Escape');
    await expect(switcher(page)).toHaveCount(0);
    await expect(menu(page)).toBeFocused();

    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Close Your tools' }).click();
    await expect(switcher(page)).toHaveCount(0);
    await expect(menu(page)).toBeFocused();

    await openMenu(page);
    await page.mouse.click(195, 30); // the dimmed area above the sheet
    await expect(switcher(page)).toHaveCount(0);
  });

  test('Send ▸ Add to Tray ▸ the Tray is reachable from the menu and shows the parked result', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('button', { name: /Add to Tray/ }).click();
    await expect(dialog(page, 'Send').getByRole('button', { name: /Added to Tray/ })).toBeVisible();
    await page.keyboard.press('Escape');

    await openMenu(page);
    await switcher(page).getByRole('button', { name: /^Tray \(2\)/ }).click();
    const tray = dialog(page, /^Tray/);
    await expect(tray).toContainText('qrcode.svg');
    await expect(tray).toContainText('Kept on this device for 24 hours');
    await expect(tray).toContainText(/Deletes in 23 h/);
  });

  test('a file result chains into Image Compressor, which really processes it', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('button', { name: /^Image Compressor/ }).click();

    await expect(heading(page, 'Image Compressor')).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Inputs' })).toContainText('qrcode.svg');
    await run(page).click();
    await expect(page.getByRole('tabpanel', { name: /^Result/ })).toContainText(/Reduced by|Saved|Already as small/, { timeout: 15000 });
  });

  test('a text result is poured into another tool from the Send sheet', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    await page.getByRole('button', { name: 'Send' }).click();
    await dialog(page, 'Send').getByRole('searchbox', { name: 'Filter tools' }).fill('word');
    await dialog(page, 'Send').getByRole('button', { name: /^Word & Character Counter/ }).click();
    await expect(heading(page, 'Word & Character Counter')).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first()).toHaveValue(PERCENT_RESULT);
  });

  test('a merged PDF offers Download and Send, but no Copy of a caption', async ({ page }) => {
    await freshStudio(page, '?tool=pdf-merger');
    const input = page.locator('input[type="file"]').first();
    const doc = await PDFDocument.create();
    doc.addPage([100, 100]);
    const pdf = Buffer.from(await doc.save());
    await input.setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: pdf });
    await input.setInputFiles({ name: 'b.pdf', mimeType: 'application/pdf', buffer: pdf });
    await run(page).click();
    await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'Download', exact: true }).last()).toBeVisible(); // the action bar's own
    await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(0);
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

  test('the menu popup also keeps every control at least 44px', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromMenu(page, 'qr code', 'QR Code Generator');
    await openMenu(page);
    await page.waitForTimeout(400); // let the cards finish arriving
    const small = await switcher(page).evaluate((root) => {
      const bad: string[] = [];
      root.querySelectorAll('button').forEach((el) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (r.height < 43.5 || r.width < 43.5) bad.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      });
      return bad;
    });
    expect(small, small.join(' | ')).toEqual([]);
  });

  for (const [w, h] of [[320, 640], [360, 740], [430, 932]] as const) {
    test(`fits ${w}×${h} without sideways scroll, with Run and the menu reachable`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await freshStudio(page, '?tool=percentage-calculator');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await expect(run(page)).toBeInViewport();
      await expect(menu(page)).toBeInViewport();
      await openMenu(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('landscape keeps Run and the menu reachable', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await freshStudio(page, '?tool=percentage-calculator');
    await expect(run(page)).toBeInViewport();
    await expect(menu(page)).toBeInViewport();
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
    await freshStudio(page, '?tool=percentage-calculator');
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Me' }).click();
    await dialog(page, 'Me').getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Me' }).click();
    await dialog(page, 'Me').getByRole('radio', { name: 'Light' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('the sign-in modal takes focus, traps Tab, closes on Escape and returns focus', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Me' }).click();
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

  test('menu ▸ Find a tool ▸ Escape returns focus to the page, not nowhere', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Find a tool' }).click();
    await expect(dialog(page, 'Tools')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page, 'Tools')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe('BODY');
  });

  test('closing a tool inside the menu keeps focus inside the menu', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openToolFromMenu(page, 'qr code', 'QR Code Generator');
    await openMenu(page);
    await switcher(page).getByRole('button', { name: 'Close QR Code Generator' }).click();
    await expect.poll(() => switcher(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
  });

  test('the menu button warns when Tray items are about to be deleted', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, STORAGE_KEY);
    await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((resolve, reject) => {
        const open = indexedDB.open('banao_tray_v1', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('items', { keyPath: 'id' });
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      await new Promise<void>((resolve) => {
        const tx = db.transaction('items', 'readwrite');
        tx.objectStore('items').put({ id: 'n', kind: 'text', name: 'old-note', mimeType: 'text/plain', text: 'x', size: 1, source: 'Seed', createdAt: Date.now() - 23.5 * 3600 * 1000 });
        tx.oncomplete = () => resolve();
      });
      db.close();
    });
    await page.goto('/studio?tool=percentage-calculator');
    await expect(menu(page)).toHaveAccessibleName(/Tray items will be deleted soon/);
    await openMenu(page);
    await switcher(page).getByRole('button', { name: /^Tray/ }).click();
    await expect(dialog(page, /^Tray/).getByRole('alert')).toContainText(/will be deleted within 2 hours/);
  });

  test('a ?tool= link is used once and leaves the URL', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await expect.poll(() => new URL(page.url()).search).toBe('');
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
    await expect(menu(page)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
    expect(await page.evaluate(() => (window as any).__lightFlash)).toBe(false);
    await context.close();
  });

  test('corrupted saved state never breaks the phone Studio', async ({ page }) => {
    await page.goto('/studio');
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, STORAGE_KEY);
    await page.evaluate((key) => localStorage.setItem(key, '{not json'), STORAGE_KEY);
    await page.goto('/studio');
    await expect(menu(page)).toBeVisible();
  });
});
