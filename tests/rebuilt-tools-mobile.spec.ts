import { test, expect, type Page } from '@playwright/test';

/**
 * The watermark eraser on a phone: drawing the box with a finger (real touch events), the page not scrolling away
 * under the finger while it draws, and thumb-sized buttons. Runs in the phone project (see playwright.config.ts).
 */
async function openWithPicture(page: Page) {
  await page.goto('/tool/image-watermark-eraser');
  const png = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 300; c.height = 200;
      const x = c.getContext('2d')!;
      x.fillStyle = '#4488cc'; x.fillRect(0, 0, 300, 200);
      x.fillStyle = '#000'; x.fillRect(220, 180, 70, 14);
      return c.toDataURL('image/png').split(',')[1];
    }),
    'base64'
  );
  await page.locator('#file-input-file').setInputFiles({ name: 'phone.png', mimeType: 'image/png', buffer: png });
  const surface = page.locator('[data-region-surface]');
  await expect(surface).toBeVisible();
  await surface.scrollIntoViewIfNeeded();
  return surface;
}

test('a finger can draw the box on the picture, and the page stays put', async ({ page }) => {
  const surface = await openWithPicture(page);

  // the picture claims its own touches, so dragging on it draws instead of scrolling the page
  expect(await surface.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');

  const box = (await surface.boundingBox())!;
  const at = (fx: number, fy: number) => ({ x: Math.round(box.x + box.width * fx), y: Math.round(box.y + box.height * fy) });
  const from = at(0.68, 0.88), to = at(0.98, 0.99);
  const scrollBefore = await page.evaluate(() => window.scrollY);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 5; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / 5, y: from.y + ((to.y - from.y) * i) / 5 }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  await expect(page.getByText('1 box marked')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
});

test('quick spots and remove work with a tap, and the buttons are thumb-sized', async ({ page }) => {
  await openWithPicture(page);
  const spot = page.getByRole('button', { name: 'Bottom right' });
  expect((await spot.boundingBox())!.height).toBeGreaterThanOrEqual(36);
  await spot.tap();
  await expect(page.getByText('1 box marked')).toBeVisible();

  const remove = page.getByRole('button', { name: 'Remove box 1' });
  const size = (await remove.boundingBox())!;
  expect(size.width).toBeGreaterThanOrEqual(24);
  expect(size.height).toBeGreaterThanOrEqual(24);
  await remove.tap();
  await expect(page.getByText('Drag across the picture to mark the watermark.')).toBeVisible();
});
