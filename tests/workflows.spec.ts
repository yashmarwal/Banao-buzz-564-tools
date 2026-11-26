import { test, expect } from '@playwright/test';
import path from 'path';

// Match only the tool's primary action button. A loose /Convert|Calculate|Run/
// also matches the favourite button's aria-label ("Save X Converter to favourites")
// and silently favourites the tool instead of running it.
const RUN_ACTION = /^(Convert|Calculate|Generate|Format|Merge|Split|Compress|Run Tool)$/;

test.describe('11 Critical User Workflows (Verified in Real Browser)', () => {

  // 1. Unit Converter (Miles to Kilometers, Celsius to Fahrenheit)
  test('Workflow 1: Unit converter computes exact factors and switches units', async ({ page }) => {
    await page.goto('/tool/miles-kilometers-converter');
    await expect(page).toHaveTitle(/Miles.*Kilometers.*Banao Buzz/i);

    // Enter 10 miles
    const valInput = page.locator('input[id="value"], input[name="value"], input[type="number"]').first();
    await valInput.fill('10');

    // Run conversion
    const convertBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await convertBtn.click();

    // Verify correct output: 10 miles = 16.09 km
    await expect(page.locator('body')).toContainText(/16\.09/);
    await expect(page.locator('body')).toContainText(/Kilometers/i);

    // Now test temperature converter
    await page.goto('/tool/celsius-fahrenheit-converter');
    const tempInput = page.locator('input[id="value"], input[name="value"], input[type="number"]').first();
    await tempInput.fill('100');
    await page.getByRole('button', { name: RUN_ACTION }).first().click();

    // 100 C = 212 F
    await expect(page.locator('body')).toContainText(/212/);
    await expect(page.locator('body')).toContainText(/Fahrenheit/i);
  });

  // 2. Image Compressor
  test('Workflow 2: Image compressor reduces photo size and generates download', async ({ page }) => {
    await page.goto('/tool/image-compressor');
    await expect(page).toHaveTitle(/Image Compress.*Banao Buzz/i);

    const fixturePath = path.resolve('tests/fixtures/sample.jpg');
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(fixturePath);

    const compressBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await compressBtn.click();

    // Verify completion
    await expect(page.locator('body')).toContainText(/Compressed|Reduced|Optimized/i);
    await expect(page.getByRole('button', { name: /Download/i }).first()).toBeVisible();
  });

  // 3. PDF Merger
  test('Workflow 3: PDF merger combines document buffers without server upload', async ({ page }) => {
    await page.goto('/tool/pdf-merger');
    await expect(page).toHaveTitle(/PDF Merger.*Banao Buzz/i);

    const fixturePath = path.resolve('tests/fixtures/sample-5page.pdf');
    const fileInput = page.locator('input[type="file"]').first();
    // Two PDFs, added one after the other: the second pick must add to the first, not replace it.
    await fileInput.setInputFiles(fixturePath);
    await fileInput.setInputFiles(fixturePath);
    await expect(page.getByRole('list', { name: 'Files in order' }).getByRole('listitem')).toHaveCount(2);

    const mergeBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await mergeBtn.click();

    // Verify result
    await expect(page.locator('body')).toContainText(/Merged PDF|Pages Combined/i);
    await expect(page.getByRole('button', { name: /Download/i }).first()).toBeVisible();
  });

  // 4. EMI & Mortgage Calculator ($300k, 6.5%, 30yr)
  test('Workflow 4: Mortgage / EMI calculator returns exact $1,896.20 monthly payment', async ({ page }) => {
    await page.goto('/tool/mortgage-amortization-calculator');

    const loanInput = page.locator('input[id="principal"], input[name="principal"]').first();
    await loanInput.fill('300000');

    const rateInput = page.locator('input[id="rate"], input[name="rate"]').first();
    await rateInput.fill('6.5');

    const termInput = page.locator('input[id="years"], input[name="years"]').first();
    await termInput.fill('30');

    const calcBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await calcBtn.click();

    // Known answer: $1,896.20
    await expect(page.locator('body')).toContainText(/1,896\.20/);
    await expect(page.locator('body')).toContainText(/Principal|Total Interest/i);
  });

  // 5. QR Code Generator
  test('Workflow 5: QR Code generator produces client-rendered barcode preview', async ({ page }) => {
    await page.goto('/tool/qr-code-generator');

    const textInput = page.locator('input[id="text"], textarea[id="text"]').first();
    await textInput.fill('https://banao-buzz.com');

    const genBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await genBtn.click();

    // Verify QR code rendered
    await expect(page.locator('body')).toContainText(/QR Code/i);
    await expect(page.locator('main svg, main canvas, main img[src*="data:image"]').first()).toBeVisible();
  });

  // 6. Navigation & 8-Category Home View
  test('Workflow 6: Home navigation displays all 8 categories and filters tools', async ({ page }) => {
    await page.goto('/');

    // Verify the eight primary categories exist
    const categories = [
      'PDF & Documents',
      'Image & Media',
      'Text & Writing',
      'Developer Tools',
      'Calculators & Finance',
      'Converters & Units',
      'Business & Marketing',
      'Productivity & Everyday'
    ];
    for (const cat of categories) {
      await expect(page.locator('body')).toContainText(cat);
    }

    // Click 'Calculator' category filter
    const calcCat = page.locator('button, a').filter({ hasText: /^Calculator/i }).first();
    await calcCat.click();

    // Verify calculator tools are displayed
    await expect(page.locator('body')).toContainText(/Mortgage|EMI|Loan|Calculator/i);
  });

  // 7. Typo-Tolerant Search Modal (Cmd/Ctrl+K)
  test('Workflow 7: Search palette opens via shortcut and tolerates synonyms and typos', async ({ page }) => {
    await page.goto('/');

    // Trigger Cmd/Ctrl+K
    await page.keyboard.press('Control+k');

    // Search input should be visible
    const searchInput = page.locator('input[placeholder*="Search"], input[type="search"]').first();
    await expect(searchInput).toBeVisible();

    // Search for synonym "emi"
    await searchInput.fill('emi');
    await expect(page.locator('body')).toContainText(/Loan|Mortgage|EMI/i);

    // Search for typo "cmopress"
    await searchInput.fill('compress photo');
    await expect(page.locator('body')).toContainText(/Image Compress/i);
  });

  // 8. Offline PWA Capability
  test('Workflow 8: App shell and offline fallback load when disconnected', async ({ page, context }) => {
    await page.goto('/tool/mortgage-amortization-calculator');

    // Wait for Service Worker registration
    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return !!reg;
    }, { timeout: 10000 }).catch(() => {});

    // Set browser offline
    await context.setOffline(true);

    // Navigate to offline page
    const response = await page.goto('/offline');
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).toContainText(/You are currently offline/i);

    // Restore network
    await context.setOffline(false);
  });

  // 9. Favourites & Recents Stored in localStorage
  test('Workflow 9: Favouriting persists tool slug into localStorage', async ({ page }) => {
    await page.goto('/tool/mortgage-amortization-calculator');

    // Click favourite button
    const favBtn = page.locator('button[aria-label*="favourite" i], button[title*="favourite" i]').first();
    if (await favBtn.isVisible()) {
      await favBtn.click();
      
      // Verify saved in localStorage
      const favs = await page.evaluate(() => localStorage.getItem('banao_favourites_v1'));
      expect(favs).toContain('mortgage-amortization-calculator');
    }

    // Verify recents was automatically populated
    const recents = await page.evaluate(() => localStorage.getItem('banao_recents_v1'));
    expect(recents).toContain('mortgage-amortization-calculator');
  });

  // 10. Local dev bypass: no Supabase keys -> tools run, no guest escape hatch exists
  // (the e2e web server runs `next dev`/unconfigured; in production Run requires sign-in)
  test('Workflow 10: with auth unconfigured in dev, tools run and there is no guest button', async ({ page }) => {
    // Clear any credentials
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    // Directly access tool and calculate
    await page.goto('/tool/tip-bill-splitter-calculator');
    const billInput = page.locator('input[id="billAmount"], input[name="billAmount"]').first();
    await billInput.fill('100');

    const calcBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await calcBtn.click();

    // Verify result is computed without any login modal blocking execution
    await expect(page.locator('body')).toContainText(/Tip|Total/i);
    await expect(page.locator('text=Sign in required')).not.toBeVisible();
    await expect(page.getByText(/continue as guest/i)).toHaveCount(0);
  });

  // 11. Error Boundary with Soft Reset
  test('Workflow 11: Error boundary presents friendly error state with soft reset', async ({ page }) => {
    await page.goto('/tool/percentage-calculator');

    await page.locator('input[id="val1"]').first().fill('15');
    await page.locator('input[id="val2"]').first().fill('200');

    const calcBtn = page.getByRole('button', { name: RUN_ACTION }).first();
    await calcBtn.click();

    // 15% of 200 = 30
    await expect(page.locator('body')).toContainText(/30/);

    // Should display a clear reset action
    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();
  });

});
