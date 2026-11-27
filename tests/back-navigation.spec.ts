import { test, expect } from '@playwright/test';

/**
 * Back goes to the screen or page you were on before, never out of the site by accident and never to the hero.
 * Phone Studio: each screen is a step in the browser history, so the Studio's Back button and the device back button
 * do the same thing and both return to the previous screen.
 */
test.use({ viewport: { width: 390, height: 780 } });

test('in the phone Studio, Back returns to the previous screen, and the browser back does the same', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Buzz Studio/ }).first().click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Buzz Studio' })).toBeVisible();

  // open an app: the full-screen tool is shown
  await page.getByRole('button', { name: 'PDF Merger' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'PDF Merger' })).toBeVisible();

  // the Studio's Back button returns to the Studio's home screen, not out of the Studio
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Buzz Studio' })).toBeVisible();
  await expect(page).toHaveURL(/\/studio$/);

  // the device or browser back does the same thing as the button, from the same place
  await page.goto('/');
  await page.getByRole('link', { name: /Buzz Studio/ }).first().click();
  await page.getByRole('button', { name: 'PDF Merger' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'PDF Merger' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Buzz Studio' })).toBeVisible();
});

test('from the Studio home screen, browser back goes to the page you were on before, not the hero of a new page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Buzz Studio/ }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Buzz Studio' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /Everyday tools/ })).toBeVisible();
});

test('back on the site returns to the same place on the page you left, not the top or the bottom', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // a place part-way down the list, with the tool's link in view there
  const link = page.locator('a[href="/tool/pdf-merger"]:has(span.font-mono)').first();
  await page.evaluate(() => window.scrollTo(0, 1400));
  await page.waitForTimeout(400);
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(300);
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: /PDF Merger/ })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => window.scrollY);
  expect(Math.abs(after - before), `scrolled back to ${after}, was ${before}`).toBeLessThan(120);
});
