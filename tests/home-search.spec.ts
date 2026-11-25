import { test, expect } from '@playwright/test';

/** The suggestions under the home page search box: a long list scrolls inside itself and stays open while you do. */
for (const [name, viewport] of [['desktop', { width: 1280, height: 520 }], ['phone', { width: 390, height: 640 }]] as const) {
  test(`suggestions scroll and stay open (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const input = page.getByRole('textbox', { name: 'Search tools' }).first();
    await input.fill('pdf');
    const list = page.getByRole('region', { name: 'Search suggestions' });
    await expect(list).toBeVisible();

    const m = await list.evaluate((el) => ({ scrollable: el.scrollHeight > el.clientHeight, overflowY: getComputedStyle(el).overflowY, bottom: el.getBoundingClientRect().bottom, clipY: getComputedStyle(el.closest('section')!).overflowY, height: el.getBoundingClientRect().height }));
    expect(m.overflowY).toBe('auto');
    expect(m.scrollable).toBe(true);
    expect(m.clipY).toBe('visible'); // the hero box no longer cuts the list off at its bottom edge
    expect(m.height).toBeLessThanOrEqual(viewport.height * 0.55 + 1); // and it is never taller than about half the screen

    // pressing on the list (as you do to grab its scrollbar) must not close it: focus stays inside the search box
    await list.scrollIntoViewIfNeeded();
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width - 6, box.y + Math.min(60, box.height / 2));
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, 2); // let go somewhere else, so it is a press and not a click on a tool
    await page.mouse.up();
    await page.waitForTimeout(400); // longer than the 120 ms the list waits before closing
    await expect(list).toBeVisible();

    await list.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(list).toBeVisible();
    await expect(list.getByRole('button', { name: /See all results/ })).toBeVisible(); // the last row is reachable
    expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });
}
