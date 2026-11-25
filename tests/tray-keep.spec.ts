import { test, expect, type Page } from '@playwright/test';

/**
 * The Tray keeps results on this device for 24 hours, warns before deleting, and deletes on time.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1440, height: 900 } });

const HOUR = 3600 * 1000;

type Seed = { id: string; text: string; ageHours: number };

/** Write items straight into the Tray's own storage, the way an earlier visit would have left them. */
async function seed(page: Page, items: Seed[]) {
  await page.goto('/studio'); // lets the app create its storage first
  await page.waitForFunction(() => localStorage.getItem('banao_studio_v1') !== null);
  await page.evaluate(
    async ({ items, hour }) => {
      const db: IDBDatabase = await new Promise((resolve, reject) => {
        const open = indexedDB.open('banao_tray_v1', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('items', { keyPath: 'id' });
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('items', 'readwrite');
        for (const i of items) {
          tx.objectStore('items').put({
            id: i.id,
            kind: 'text',
            name: i.id,
            mimeType: 'text/plain',
            text: i.text,
            size: i.text.length,
            source: 'Seed',
            createdAt: Date.now() - i.ageHours * hour
          });
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    },
    { items, hour: HOUR }
  );
  // The Tray button lives in the tab bar, which only shows once a tool is open.
  await page.goto('/studio?tool=percentage-calculator');
  await expect(page.getByRole('tab', { name: 'Percentage Calculator' })).toBeVisible();
}

const toggle = (page: Page) => page.getByRole('button', { name: /^Tray, / });
const drawer = (page: Page) => page.getByRole('complementary', { name: 'Tray' });

test.describe('Tray keeps results for 24 hours', () => {
  test('a recent item comes back after a reload, with how long it has left', async ({ page }) => {
    await seed(page, [{ id: 'fresh-note', text: 'hello', ageHours: 1 }]);
    await expect(toggle(page)).toHaveAccessibleName('Tray, 1 item');
    await toggle(page).click();
    await expect(drawer(page)).toContainText('fresh-note');
    await expect(drawer(page)).toContainText(/Deletes in 22 h/);
    await expect(drawer(page)).toContainText('Kept on this device for 24 hours');
    await expect(drawer(page).getByRole('alert')).toHaveCount(0); // plenty of time left: no warning
  });

  test('an item with under 2 hours left carries a warning', async ({ page }) => {
    await seed(page, [{ id: 'old-note', text: 'hello', ageHours: 23.5 }]);
    await toggle(page).click();
    await expect(drawer(page).getByRole('alert')).toContainText(/1 item will be deleted within 2 hours/);
    await expect(drawer(page)).toContainText(/Deletes in \d+ min/);
  });

  test('an item older than 24 hours is deleted when the Studio opens, and the person is told', async ({ page }) => {
    await seed(page, [
      { id: 'keeper', text: 'x', ageHours: 2 },
      { id: 'stale-note', text: 'y', ageHours: 25 }
    ]);
    await expect(toggle(page)).toHaveAccessibleName('Tray, 1 item');
    await toggle(page).click();
    await expect(drawer(page)).toContainText('keeper');
    await expect(drawer(page)).not.toContainText('stale-note');
    await expect(drawer(page).getByRole('status').first()).toContainText(/1 item was deleted because it was more than 24 hours old/);

    await drawer(page).getByRole('button', { name: 'Dismiss this message' }).click();
    await expect(drawer(page).getByText(/more than 24 hours old/)).toHaveCount(0);

    // really gone from storage, not just hidden: a reload shows no second notice
    await page.reload();
    await expect(toggle(page)).toHaveAccessibleName('Tray, 1 item');
    await toggle(page).click();
    await expect(drawer(page).getByText(/more than 24 hours old/)).toHaveCount(0);
  });

  test('removing an item removes it from storage too', async ({ page }) => {
    await seed(page, [{ id: 'remove-me', text: 'x', ageHours: 1 }]);
    await toggle(page).click();
    await drawer(page).getByRole('button', { name: 'Remove remove-me' }).click();
    await expect(toggle(page)).toHaveAccessibleName('Tray, 0 items');
    await page.reload();
    await expect(toggle(page)).toHaveAccessibleName('Tray, 0 items');
  });

  test('Clear all empties the saved Tray as well', async ({ page }) => {
    await seed(page, [
      { id: 'a', text: 'x', ageHours: 1 },
      { id: 'b', text: 'y', ageHours: 2 }
    ]);
    await toggle(page).click();
    await drawer(page).getByRole('button', { name: 'Clear all' }).click();
    await page.reload();
    await expect(toggle(page)).toHaveAccessibleName('Tray, 0 items');
  });

  test('damaged saved records are ignored instead of breaking the Studio', async ({ page }) => {
    await page.goto('/studio');
    await page.waitForFunction(() => localStorage.getItem('banao_studio_v1') !== null);
    await page.evaluate(async () => {
      const db: IDBDatabase = await new Promise((resolve, reject) => {
        const open = indexedDB.open('banao_tray_v1', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('items', { keyPath: 'id' });
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      await new Promise<void>((resolve) => {
        const tx = db.transaction('items', 'readwrite');
        tx.objectStore('items').put({ id: 'broken', kind: 'file', createdAt: 'yesterday' });
        tx.objectStore('items').put({ id: 'ok', kind: 'text', name: 'ok-note', mimeType: 'text/plain', text: 'fine', size: 4, source: 'Seed', createdAt: Date.now() });
        tx.oncomplete = () => resolve();
      });
      db.close();
    });
    await page.goto('/studio?tool=percentage-calculator');
    await expect(toggle(page)).toHaveAccessibleName('Tray, 1 item');
  });

  test('a freshly sent result is kept across a reload and gets a 24 hour clock', async ({ page }) => {
    await page.goto('/studio?tool=percentage-calculator');
    await page.getByRole('tabpanel').getByRole('button', { name: /^Calculate$/ }).click();
    await page.getByRole('tabpanel').getByRole('button', { name: /Send to Tray/ }).click();
    await page.reload();
    await toggle(page).click();
    await expect(drawer(page)).toContainText(/Deletes in 23 h/);
  });
});
