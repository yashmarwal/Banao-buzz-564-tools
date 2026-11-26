import { test, expect } from '@playwright/test';

/** The ranked list of popular tools: every row stays inside its card, with its arrow showing and a one-line description that ends cleanly. */
for (const [name, width] of [['phone', 390], ['narrow phone', 320], ['tablet', 768], ['desktop', 1280]] as const) {
  test(`popular tools: no row runs past the card (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const rows = page.locator('a[href^="/tool/"]').filter({ has: page.locator('span.font-mono') });
    await expect(rows).toHaveCount(8);
    await rows.first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 8; i++) {
      const row = rows.nth(i);
      const box = (await row.boundingBox())!;
      expect(box.x + box.width, `row ${i + 1} is wider than the screen`).toBeLessThanOrEqual(width + 1);
      const arrow = (await row.locator('svg').last().boundingBox())!;
      expect(arrow.x + arrow.width, `row ${i + 1}: the arrow is cut off`).toBeLessThanOrEqual(box.x + box.width + 1);
      const description = row.locator('span.truncate').last();
      expect(await description.evaluate((el) => el.getBoundingClientRect().right <= el.closest('a')!.getBoundingClientRect().right), `row ${i + 1}: the description spills out`).toBe(true);
      expect(await description.evaluate((el) => getComputedStyle(el).textOverflow), 'a long description ends in an ellipsis').toBe('ellipsis');
      expect(Math.round((await description.boundingBox())!.height), 'stays one line').toBeLessThan(20);
    }
  });
}
