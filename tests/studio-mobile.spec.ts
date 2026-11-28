import { test, expect, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

/**
 * The phone Studio behaves like a phone: Home screen of apps, apps full screen that stay open in Recents,
 * Back / Home / Recents buttons, and a Control panel. Verified on a phone-shaped browser (touch, iPhone 13 screen).
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */

const STORAGE_KEY = 'banao_studio_v1';
const PERCENT_RESULT = /15% of 200 is 30/;

const navBar = (page: Page) => page.getByRole('navigation', { name: 'Phone navigation' });
const backButton = (page: Page) => navBar(page).getByRole('button', { name: 'Back' });
const homeButton = (page: Page) => navBar(page).getByRole('button', { name: 'Home' });
const recentsButton = (page: Page) => navBar(page).getByRole('button', { name: /^Recent apps/ });
const controlButton = (page: Page) => page.getByRole('button', { name: 'Control panel' }).first();
const controlPanel = (page: Page) => page.getByRole('dialog', { name: 'Control panel' });
const heading = (page: Page, title: string) => page.getByRole('heading', { level: 1, name: title });
const dialog = (page: Page, name: string | RegExp) => page.getByRole('dialog', typeof name === 'string' ? { name, exact: true } : { name });
const run = (page: Page) => page.getByRole('button', { name: /^(Run Tool|Calculate|Convert|Generate|Format|Compress|Reduce|Merge)/ }).first();
const resultTab = (page: Page) => page.getByRole('tab', { name: /^Result/ });
const inputsTab = (page: Page) => page.getByRole('tab', { name: 'Inputs' });
const dockButton = (page: Page, name: string | RegExp) => page.getByRole('group', { name: 'Dock' }).getByRole('button', { name });

async function freshStudio(page: Page, query = '') {
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto(`/studio${query}`);
  await expect(navBar(page)).toBeVisible();
}

/** Open an app by searching for it, from wherever you are. */
async function openBySearch(page: Page, search: string, title: string) {
  await homeButton(page).click();
  await page.getByRole('button', { name: /^Search \d+ tools/ }).click();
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
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeEnabled();
}

async function seedTray(page: Page, ageHours: number) {
  await page.goto('/studio');
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, STORAGE_KEY);
  await page.evaluate(async (age) => {
    const db: IDBDatabase = await new Promise((resolve, reject) => {
      const open = indexedDB.open('banao_tray_v1', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('items', { keyPath: 'id' });
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    await new Promise<void>((resolve) => {
      const tx = db.transaction('items', 'readwrite');
      tx.objectStore('items').put({ id: 'n', kind: 'text', name: 'old-note', mimeType: 'text/plain', text: 'x', size: 1, source: 'Seed', createdAt: Date.now() - age * 3600 * 1000 });
      tx.oncomplete = () => resolve();
    });
    db.close();
  }, ageHours);
}

test.describe('Phone: Home screen and apps', () => {
  test('starts on Home: apps as icons, folders, a dock, and the three phone buttons', async ({ page }) => {
    await freshStudio(page);
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Percentage Calculator/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^PDF & Documents folder/ })).toBeVisible();
    for (const name of ['Tray', 'Recipes', 'Search', 'Settings']) await expect(dockButton(page, new RegExp(`^${name}`))).toBeVisible();
    await expect(backButton(page)).toBeDisabled(); // nowhere to go back to on Home
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 0 open');
  });

  test('tapping an icon opens the app full screen; running it jumps to the Result; Copy confirms', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await freshStudio(page);
    await page.getByRole('button', { name: /^Percentage Calculator/ }).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Search \d+ tools/ })).toHaveCount(0); // Home is not on screen
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true');

    await run(page).click();
    await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: /^Result/ })).toContainText(PERCENT_RESULT);
    await page.getByRole('button', { name: 'Copy', exact: true }).last().click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  });

  test('a mistake in one field stays on the Inputs view', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await page.getByRole('tabpanel', { name: 'Inputs' }).getByRole('spinbutton').first().fill('');
    await run(page).click();
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true');
  });

  test('Back from a Result goes to the Inputs first, then Home; the app stays open', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true');

    await backButton(page).click();
    await expect(inputsTab(page)).toHaveAttribute('aria-selected', 'true'); // still in the app
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();

    await backButton(page).click();
    await expect(heading(page, 'Buzz Studio')).toBeVisible(); // now Home
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 1 open');
    await expect(page.getByRole('button', { name: 'Percentage Calculator, open' })).toBeVisible();
  });

  test('Home keeps every app exactly as you left it: typed text survives', async ({ page }) => {
    await freshStudio(page, '?tool=word-character-counter');
    const box = () => page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first();
    await box().fill('typed before going Home');

    await homeButton(page).click();
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
    await page.getByRole('button', { name: /^Word & Character Counter/ }).click();
    await expect(box()).toHaveValue('typed before going Home');
  });

  test('reloading returns to Home with your apps still open', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await page.reload();
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 1 open');
  });

  test('a category folder opens as a popup of its apps', async ({ page }) => {
    await freshStudio(page);
    await page.getByRole('button', { name: /^Calculators & Finance folder/ }).click();
    const folder = dialog(page, 'Calculators & Finance');
    await expect(folder).toBeVisible();
    await folder.getByRole('button', { name: /^Percentage Calculator/ }).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
  });

  test('search finds any tool and opens it as an app', async ({ page }) => {
    await freshStudio(page);
    await openBySearch(page, 'qr code', 'QR Code Generator');
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 1 open');
  });
});

test.describe('Phone: Recents', () => {
  test('shows every open app as a card with what it has done; tap to go back to it', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    await openBySearch(page, 'qr code', 'QR Code Generator');

    await recentsButton(page).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Recent apps' })).toBeVisible();
    const calc = page.getByRole('button', { name: /^Percentage Calculator\./ });
    await expect(calc).toHaveAccessibleName(/Result: 30/); // the card says what the app produced
    await expect(page.getByRole('button', { name: /^QR Code Generator\. Not run yet/ })).toBeVisible();

    await calc.click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
    await expect(resultTab(page)).toHaveAttribute('aria-selected', 'true'); // exactly as it was left
  });

  test('swiping a card up closes it; ✕ and Close all work; an empty Recents offers Home', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openBySearch(page, 'qr code', 'QR Code Generator');
    await openBySearch(page, 'word', 'Word & Character Counter');

    await recentsButton(page).click();
    const card = page.getByRole('button', { name: /^Word & Character Counter\./ });
    const box = (await card.boundingBox())!;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height / 2 - 120, { steps: 8 });
    await page.mouse.move(x, box.y + box.height / 2 - 240, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByRole('button', { name: /^Word & Character Counter\./ })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Recent apps' })).toBeVisible(); // a swipe is not a tap: still in Recents
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 2 open');

    await page.getByRole('button', { name: 'Close QR Code Generator' }).click();
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 1 open');

    await page.getByRole('button', { name: 'Close all' }).click();
    await expect(page.getByText('No recent apps')).toBeVisible();
    await page.getByRole('button', { name: 'Go to Home' }).click();
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
  });

  test('a small slow drag springs the card back instead of closing it', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await recentsButton(page).click();
    const card = page.getByRole('button', { name: /^Percentage Calculator\./ });
    const box = (await card.boundingBox())!;
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) {
      await page.mouse.move(x, box.y + box.height / 2 - i * 5); // 40px in all, slowly: no fling
      await page.waitForTimeout(70);
    }
    await page.mouse.up();
    await expect(card).toBeVisible();
  });

  test('pressing Recents again, or Back, returns to where you were', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await recentsButton(page).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Recent apps' })).toBeVisible();
    await recentsButton(page).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();

    await recentsButton(page).click();
    await backButton(page).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
  });
});

test.describe('Phone: Control panel', () => {
  test('opens from the button, toggles dark mode, and closes with Escape returning focus', async ({ page }) => {
    await freshStudio(page);
    await controlButton(page).click();
    await expect(controlPanel(page)).toBeVisible();

    const dark = controlPanel(page).getByRole('button', { name: /^Dark mode/ });
    await expect(dark).toHaveAttribute('aria-pressed', 'false');
    await dark.click();
    await expect(dark).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.keyboard.press('Escape');
    await expect(controlPanel(page)).toHaveCount(0);
    await expect(controlButton(page)).toBeFocused();

    await page.reload(); // the choice is kept
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('pulling down on the top bar opens it, tapping outside closes it', async ({ page, context }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    const client = await context.newCDPSession(page);
    const header = page.locator('header:visible').first();
    const box = (await header.boundingBox())!;
    const x = box.x + 80;
    const touch = (type: string, y: number) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', box.y + 20);
    await touch('touchMove', box.y + 60);
    await touch('touchMove', box.y + 120);
    await touch('touchEnd', 0);
    await expect(controlPanel(page)).toBeVisible();

    await page.mouse.click(195, 620); // the dimmed area below the panel
    await expect(controlPanel(page)).toHaveCount(0);
  });

  test('its tiles open the built-in apps, and Close all apps empties Recents', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await controlButton(page).click();
    await controlPanel(page).getByRole('button', { name: /^Tray/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /^Tray/ })).toBeVisible();

    await controlButton(page).click();
    await expect(controlPanel(page).getByRole('button', { name: /^Close all apps/ })).toContainText('1 open');
    await controlPanel(page).getByRole('button', { name: /^Close all apps/ }).click();
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 0 open');
  });

  test('the account row offers Sign in, and the sign-in modal takes focus and closes on Escape', async ({ page }) => {
    await freshStudio(page);
    await controlButton(page).click();
    await controlPanel(page).getByRole('button', { name: 'Sign in' }).click();
    const modal = page.getByRole('dialog', { name: /Sign in to run tools|Create your free account/ });
    await expect(modal).toBeVisible();
    await expect.poll(() => modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    const box = await modal.getByRole('button', { name: 'Close sign-in' }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(43.5);
    expect(box!.height).toBeGreaterThanOrEqual(43.5);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });
});

test.describe('Phone: Tray and Settings are apps', () => {
  test('Send ▸ Add to Tray ▸ the Tray app shows it, how long it is kept, and Back returns', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await dialog(page, 'Send').getByRole('button', { name: /Add to Tray/ }).click();
    await expect(dialog(page, 'Send').getByRole('button', { name: /Added to Tray/ })).toBeVisible();
    await page.keyboard.press('Escape');

    await homeButton(page).click();
    await expect(dockButton(page, /^Tray, 2/)).toBeVisible();
    await dockButton(page, /^Tray/).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Tray (2)' })).toBeVisible();
    await expect(page.getByText('qrcode.svg', { exact: true })).toBeVisible();
    await expect(page.getByText('Kept on this device for 24 hours')).toBeVisible();
    await expect(page.getByText(/Deletes in 23 h/).first()).toBeVisible();

    await backButton(page).click();
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
  });

  test('a file result chains into Image Compressor, which opens as an app and really processes it', async ({ page }) => {
    await runQr(page);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await dialog(page, 'Send').getByRole('button', { name: /^Image Compressor/ }).click();

    await expect(heading(page, 'Image Compressor')).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Inputs' })).toContainText('qrcode.svg');
    await run(page).click();
    await expect(page.getByRole('tabpanel', { name: /^Result/ })).toContainText(/Reduced by|Saved|Already as small/, { timeout: 15000 });
  });

  test('a text result is poured into another tool from the Send sheet', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    await page.getByRole('button', { name: 'Send', exact: true }).click();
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
    await expect(page.getByRole('button', { name: 'Download', exact: true }).last()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(0);
  });

  test('the Tray icon warns when items are about to be deleted', async ({ page }) => {
    await seedTray(page, 23.5);
    await page.goto('/studio');
    await expect(dockButton(page, /^Tray, 1, items will be deleted soon/)).toBeVisible();
    await dockButton(page, /^Tray/).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/will be deleted within 2 hours/);
  });

  test('Settings: pick a theme, and Back returns Home', async ({ page }) => {
    await freshStudio(page);
    await dockButton(page, /^Settings/).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('radio', { name: 'Light' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await backButton(page).click();
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
  });

  test('Tray, then Settings, then Back returns to where you started, not to the Tray', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await controlButton(page).click();
    await controlPanel(page).getByRole('button', { name: /^Tray/ }).click();
    await controlButton(page).click();
    await controlPanel(page).getByRole('button', { name: /^Settings/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await backButton(page).click();
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
  });
});

test.describe('Phone: fit and touch', () => {
  test('every control on Home, in an app, in Recents and in the Control panel is at least 44px', async ({ page }) => {
    const small = () =>
      page.evaluate(() => {
        const bad: string[] = [];
        document.querySelectorAll('button, a[href], [role="tab"], [role="radio"]').forEach((el) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          if (el.closest('[hidden], [inert]')) return;
          if (r.height < 43.5 || r.width < 43.5) bad.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        });
        return bad;
      });
    await freshStudio(page, '?tool=percentage-calculator');
    await run(page).click();
    expect(await small(), 'app').toEqual([]);

    await homeButton(page).click();
    await page.waitForTimeout(300);
    expect(await small(), 'home').toEqual([]);

    await recentsButton(page).click();
    await page.waitForTimeout(500);
    expect(await small(), 'recents').toEqual([]);

    await homeButton(page).click();
    await controlButton(page).click();
    await page.waitForTimeout(500);
    expect(await controlPanel(page).evaluate((root) => Array.from(root.querySelectorAll('button')).filter((b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map((b) => b.textContent))).toEqual([]);
  });

  for (const [w, h] of [[320, 640], [360, 740], [430, 932]] as const) {
    test(`fits ${w}×${h}: no sideways scroll, nav bar, dock and Run all reachable`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await freshStudio(page);
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(await overflow()).toBeLessThanOrEqual(0);
      await expect(navBar(page)).toBeInViewport();
      await expect(dockButton(page, /^Tray/)).toBeInViewport();

      await page.getByRole('button', { name: /^Percentage Calculator/ }).click();
      await expect(run(page)).toBeInViewport();
      await expect(navBar(page)).toBeInViewport();
      expect(await overflow()).toBeLessThanOrEqual(0);

      await run(page).click();
      await expect(page.getByRole('button', { name: 'Download', exact: true }).last()).toBeInViewport();
      expect(await overflow()).toBeLessThanOrEqual(0);

      await recentsButton(page).click();
      await expect(page.getByRole('button', { name: 'Close all' })).toBeInViewport();
      expect(await overflow()).toBeLessThanOrEqual(0);
    });
  }

  test('landscape keeps Run and the phone buttons reachable', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await freshStudio(page, '?tool=percentage-calculator');
    await expect(run(page)).toBeInViewport();
    await expect(navBar(page)).toBeInViewport();
  });

  test('rotating keeps open apps and typed work', async ({ page }) => {
    await freshStudio(page, '?tool=word-character-counter');
    const box = () => page.getByRole('tabpanel', { name: 'Inputs' }).locator('textarea').first();
    await box().fill('typed before rotating');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(box()).toHaveValue('typed before rotating');
  });
});

test.describe('Phone: robustness', () => {
  test('a ?tool= link opens that app once and leaves the URL', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await expect(heading(page, 'Percentage Calculator')).toBeVisible();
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
    await expect(navBar(page)).toBeVisible();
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
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
  });
});

test.describe('leaving the Studio', () => {
  test('Exit on the Home screen goes to the website home page, and the Control panel has Exit Studio too', async ({ page }) => {
    await freshStudio(page);
    await expect(heading(page, 'Buzz Studio')).toBeVisible();
    const exit = page.getByRole('link', { name: 'Exit Studio and go to the home page' });
    expect((await exit.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await exit.click();
    await expect(page).toHaveURL(/\/$/);

    await freshStudio(page);
    await controlButton(page).click();
    await controlPanel(page).getByRole('link', { name: /^Exit Studio/ }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('your open apps are still there when you come back', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await controlButton(page).click();
    await controlPanel(page).getByRole('link', { name: /^Exit Studio/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/studio');
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 1 open');
  });
});

test.describe('Close all, with motion on', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the cards fly off one by one before the empty message appears (they do not just vanish)', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await openBySearch(page, 'qr code', 'QR Code Generator');
    await openBySearch(page, 'word', 'Word & Character Counter');
    await recentsButton(page).click();
    const cards = page.getByRole('button', { name: /\. (Not run yet|.+)\. Open$/ });
    await expect(cards).toHaveCount(3);
    await page.getByRole('button', { name: 'Close all' }).click();
    // a moment later the cards are still on screen and already fading, and the empty message is not there yet
    await page.waitForTimeout(120);
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(page.getByText('No recent apps')).toHaveCount(0);
    const fading = await page.locator('section[aria-label="Recent apps"]:has(h1) li').first().evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(fading).toBeLessThan(1);
    await expect(page.getByText('No recent apps')).toBeVisible({ timeout: 4000 });
    await expect(cards).toHaveCount(0);
    await expect(recentsButton(page)).toHaveAccessibleName('Recent apps, 0 open');
  });

  test('closing the last card by ✕ also lets it leave before the message shows', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await recentsButton(page).click();
    await page.getByRole('button', { name: 'Close Percentage Calculator' }).click();
    await expect(page.getByText('No recent apps')).toBeVisible({ timeout: 4000 });
  });
});

test.describe('Phone Studio: Recents previews and live tools', () => {
  test('Recents shows what each app did: its answer on the card, not just a name', async ({ page }) => {
    await freshStudio(page, '?tool=percentage-calculator');
    await page.getByRole('button', { name: '15% of 200' }).first().click();
    await run(page).click();
    await expect(page.getByText(PERCENT_RESULT).first()).toBeVisible();

    await recentsButton(page).click();
    // the card names its answer, and shows the formula that produced it
    const card = page.getByRole('button', { name: /^Percentage Calculator\. Result: 30\. Open$/ });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Calculation Formula: 15% of 200 is 30');
  });

  test('a live timer is on screen as soon as it opens: no Run step and no result tab', async ({ page }) => {
    await freshStudio(page, '?tool=countdown-timer-with-alarm-presets');
    await expect(page.getByText('05:00').first()).toBeVisible();
    await expect(resultTab(page)).toHaveCount(0);
    await expect(run(page)).toHaveCount(0);
  });
});
