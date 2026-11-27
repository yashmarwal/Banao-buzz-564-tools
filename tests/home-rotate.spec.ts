import { test, expect, type Page } from '@playwright/test';

/** Freeze the page's clock before it loads, so the list only moves when the test moves time forward. */
async function freeze(page: Page) {
  await page.clock.install({ time: new Date('2026-01-01T10:00:00') });
  await page.clock.pauseAt(new Date('2026-01-01T10:00:00'));
}

/**
 * "Most searched": 24 ranked tools, 8 at a time. Every 5 seconds the next 8 appear (09-16, then 17-24, then back to
 * 01-08). It stops while it is pointed at, can be paused, and does not move by itself for people who ask for less motion.
 */
const rows = (page: Page) => page.locator('a[href^="/tool/"]').filter({ has: page.locator('span.font-mono') });
const ranks = async (page: Page) => (await rows(page).locator('span.font-mono').allInnerTexts()).map((s) => s.trim());
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i).padStart(2, '0'));

test('every 5 seconds the list shows the next 8 tools, and starts over after the last', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await freeze(page);
  await page.goto('/');
  await expect(rows(page)).toHaveCount(8);
  expect(await ranks(page)).toEqual(range(1, 8));
  await expect(page.getByText('Showing 1–8 of 24')).toBeVisible();
  const firstTool = await rows(page).first().getAttribute('href');

  await page.clock.runFor(4000);
  expect(await ranks(page), 'nothing changes before 5 seconds').toEqual(range(1, 8));

  await page.clock.runFor(1200);
  await expect.poll(() => ranks(page)).toEqual(range(9, 16));
  expect(await rows(page).first().getAttribute('href')).not.toBe(firstTool);
  await expect(page.getByText('Showing 9–16 of 24')).toBeVisible();

  await page.clock.runFor(5200);
  await expect.poll(() => ranks(page)).toEqual(range(17, 24));
  await page.clock.runFor(5200);
  await expect.poll(() => ranks(page)).toEqual(range(1, 8));
  await expect(rows(page)).toHaveCount(8); // always a full page
});

test('pause stops it, resume carries on, and pointing at the list holds it still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await freeze(page);
  await page.goto('/');
  await expect(rows(page)).toHaveCount(8);

  await page.getByRole('button', { name: /^Pause/ }).click();
  await page.clock.runFor(16000);
  expect(await ranks(page), 'paused: still the first page').toEqual(range(1, 8));

  await page.getByRole('button', { name: /^Resume/ }).click();
  await page.clock.runFor(5200);
  await expect.poll(() => ranks(page)).toEqual(range(9, 16));

  // pointing at the list holds it still, and moving away lets it go on
  await rows(page).first().hover();
  await page.clock.runFor(16000);
  expect(await ranks(page)).toEqual(range(9, 16));
  await page.mouse.move(2, 2);
  await page.clock.runFor(5200);
  await expect.poll(() => ranks(page)).toEqual(range(17, 24));
});

test('with reduced motion nothing changes by itself, and "next" shows the next 8', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await freeze(page);
  await page.goto('/');
  await expect(rows(page)).toHaveCount(8);
  await page.clock.runFor(20000);
  expect(await ranks(page)).toEqual(range(1, 8));
  await expect(page.getByRole('button', { name: /^Pause/ })).toHaveCount(0);

  await page.getByRole('button', { name: /next 8/i }).click();
  await expect.poll(() => ranks(page)).toEqual(range(9, 16));
});

test('every page of the list keeps each row inside its card on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (let p = 0; p < 3; p += 1) {
    await expect(rows(page)).toHaveCount(8);
    for (let i = 0; i < 8; i += 1) {
      const box = (await rows(page).nth(i).boundingBox())!;
      expect(box.x + box.width, `page ${p + 1} row ${i + 1}`).toBeLessThanOrEqual(361);
    }
    await page.getByRole('button', { name: /next 8/i }).click();
  }
  expect(await ranks(page), 'after three presses it is back at the start').toEqual(range(1, 8));
});

for (const reduced of ['no-preference', 'reduce'] as const) {
  test(`the home page hydrates cleanly, with no error on load (motion: ${reduced})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(rows(page)).toHaveCount(8);
    await page.waitForTimeout(1500);
    expect(errors, 'what the server sent and what the browser drew first must match').toEqual([]);
  });
}
