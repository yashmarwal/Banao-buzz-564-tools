import { test, expect } from '@playwright/test';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('on an iPhone, Install shows the Home Screen steps', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: IPHONE });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'Install app' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add Banao Buzz to your Home Screen' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Add to Home Screen');
  await expect(sheet).toContainText('Add');
  await context.close();
});

test('on Android, Install keeps its own path and does not show the iPhone steps', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: ANDROID });
  const page = await context.newPage();
  const messages: string[] = [];
  page.on('dialog', (d) => { messages.push(d.message()); void d.dismiss(); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Install app' }).click();
  await expect.poll(() => messages.length).toBeGreaterThan(0);
  expect(messages[0]).toContain('browser menu');
  await expect(page.getByRole('dialog', { name: 'Add Banao Buzz to your Home Screen' })).toHaveCount(0);
  await context.close();
});
