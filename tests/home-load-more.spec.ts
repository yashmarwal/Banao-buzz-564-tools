import { test, expect, type Page } from '@playwright/test';

/** The "Every tool" list opens 10 at a time. All 164 tools are still there, one button away. */
const FILTER = /Filter by name, task or keyword/;
const list = (page: Page) => page.locator('section').filter({ has: page.getByPlaceholder(FILTER) });
const cards = (page: Page) => list(page).locator('article');
const more = (page: Page) => list(page).getByRole('button', { name: /^Load \d+ more$/ });

for (const [name, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 780 }]] as const) {
  test(`opens with 10 tools and loads 10 more each time until all are shown (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(cards(page)).toHaveCount(10);
    const total = Number((await list(page).getByText(/^\d+ tools$/).first().innerText()).split(' ')[0]);
    expect(total).toBeGreaterThan(100);
    await expect(list(page).getByRole('status')).toHaveText(`Showing 10 of ${total} tools`);

    await more(page).click();
    await expect(cards(page)).toHaveCount(20);
    await expect(list(page).getByRole('status')).toHaveText(`Showing 20 of ${total} tools`);

    // keep going to the end: every press adds 10 (the last adds what is left), and then the button is gone
    for (let shown = 20; shown < total; shown += 10) {
      const left = total - shown;
      await expect(more(page)).toHaveText(`Load ${Math.min(10, left)} more`);
      await more(page).click();
      await expect(cards(page)).toHaveCount(Math.min(shown + 10, total));
    }
    await expect(more(page)).toHaveCount(0);
    await expect(list(page).getByRole('status')).toHaveText(`Showing ${total} of ${total} tools`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? innerWidth))).toBeLessThanOrEqual(1);
  });
}

test('searching or choosing a group starts again from 10, and a short list has no button', async ({ page }) => {
  await page.goto('/');
  await more(page).click();
  await expect(cards(page)).toHaveCount(20);

  await list(page).getByRole('button', { name: /^PDF/ }).first().click(); // a group
  await expect(cards(page)).toHaveCount(10);
  await expect(more(page)).toHaveText(/^Load \d+ more$/);

  await list(page).getByPlaceholder(FILTER).fill('merge'); // still inside the PDF group
  await expect(cards(page).first()).toBeVisible();
  const n = await cards(page).count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(10);
  await expect(more(page)).toHaveCount(0); // a short list has no button

  await list(page).getByPlaceholder(FILTER).fill('zzzz-no-such-tool');
  await expect(cards(page)).toHaveCount(0);
  await expect(more(page)).toHaveCount(0);
});
