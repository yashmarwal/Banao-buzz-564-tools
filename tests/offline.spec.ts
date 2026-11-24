import { test, expect } from '@playwright/test';

test.describe('PWA Offline Functionality & Tool Execution', () => {
  test('Service worker registers, caches assets, and executes calculations with network offline', async ({ page, context }) => {
    // 1. Visit Mortgage Calculator online to prime cache and register Service Worker
    await page.goto('/tool/mortgage-amortization-calculator');
    await expect(page).toHaveTitle(/Mortgage.*Banao Buzz/i);

    // Wait for Service Worker registration
    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return !!reg;
    }, { timeout: 10000 });

    // 2. Cut network off entirely
    await context.setOffline(true);

    // 3. Perform interactive calculation while completely offline
    const loanAmountInput = page.locator('input[id="principal"], input[name="principal"]').first();
    await loanAmountInput.fill('300000');

    const interestRateInput = page.locator('input[id="rate"], input[name="rate"]').first();
    await interestRateInput.fill('6.5');

    const termInput = page.locator('input[id="years"], input[name="years"]').first();
    await termInput.fill('30');

    // Click calculate (exact label: a loose /Calculate|Run/ also matches the
    // favourite button's aria-label and never runs the tool).
    const calculateBtn = page.getByRole('button', { name: /^(Convert|Calculate|Generate|Format|Run Tool)$/ }).first();
    await calculateBtn.click();

    // Verify calculation succeeds offline ($1,896.20 monthly payment)
    await expect(page.locator('body')).toContainText(/1,896\.20/);

    // 4. Navigate to precached offline fallback page while still offline
    const response = await page.goto('/offline');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText(/You are currently offline/i);
    await expect(page.locator('body')).toContainText(/Precached Offline Utilities/i);

    // 5. Restore network
    await context.setOffline(false);
  });

  test('first visit: installing the service worker never reloads the page under the user', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');
    // A reload would destroy this marker (and, for a real visitor, whatever they typed or ran).
    await page.evaluate(() => { (window as unknown as { __stillHere: boolean }).__stillHere = true; });

    await page.evaluate(() => navigator.serviceWorker.ready); // worker registered and active
    await page.waitForTimeout(2500); // long enough for it to claim the page, which is what used to trigger the reload

    const stillHere = await page.evaluate(() => (window as unknown as { __stillHere?: boolean }).__stillHere === true);
    expect(stillHere).toBe(true);
  });

  test('Manifest and PWA Icons are reachable and valid', async ({ request }) => {
    // Check manifest
    const manifestRes = await request.get('/manifest.json');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
    expect(manifest.shortcuts.length).toBeGreaterThanOrEqual(3);

    // Check 192 icon
    const icon192Res = await request.get('/icon-192.png');
    expect(icon192Res.status()).toBe(200);
    expect((await icon192Res.body()).length).toBeGreaterThan(100);

    // Check 512 icon
    const icon512Res = await request.get('/icon-512.png');
    expect(icon512Res.status()).toBe(200);
    expect((await icon512Res.body()).length).toBeGreaterThan(500);
  });
});
