import { test, expect, type Page } from '@playwright/test';

/**
 * Studio workspace, verified in a real browser (desktop viewport).
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1440, height: 900 } });

const STORAGE_KEY = 'banao_studio_v1';

async function freshStudio(page: Page, query = '') {
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto(`/studio${query}`);
  await expect(page.getByRole('complementary', { name: 'Tool library' })).toBeVisible();
}

const rail = (page: Page) => page.getByRole('complementary', { name: 'Tool library' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name });

async function openFromRail(page: Page, search: string, title: string) {
  await rail(page).getByPlaceholder('Search tools').fill(search);
  await rail(page).getByRole('button', { name: title, exact: true }).first().click();
  await expect(tab(page, title)).toHaveAttribute('aria-selected', 'true');
  await rail(page).getByPlaceholder('Search tools').fill('');
}

/**
 * Write saved Studio state the way a returning visitor would have it. We wait for the Studio's own
 * first save before seeding, otherwise that save can overwrite what we just wrote.
 */
async function seedSavedState(page: Page, value: string | object) {
  await page.goto('/studio');
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, STORAGE_KEY);
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [STORAGE_KEY, typeof value === 'string' ? value : JSON.stringify(value)]
  );
  await page.goto('/studio');
}

// The result line the Percentage tool produces for its default example (15% of 200). The example chip
// "15% of 200" is on the page before any run, so asserting on that text alone proves nothing.
const PERCENT_RESULT = /15% of 200 is 30/;

async function runActive(page: Page) {
  await page.getByRole('tabpanel').getByRole('button', { name: /^(Calculate|Convert|Generate|Format)$/ }).first().click();
}

test.describe('Studio workspace', () => {
  test('/dashboard redirects to /studio and opens the requested tool', async ({ page }) => {
    await page.goto('/studio');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/dashboard?tool=percentage-calculator');
    await expect(page).toHaveURL(/\/studio\?tool=percentage-calculator/);
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');
  });

  test('switching tabs keeps each tool\'s inputs and result', async ({ page }) => {
    await freshStudio(page);
    await openFromRail(page, 'percentage', 'Percentage Calculator');
    await expect(page.getByRole('tabpanel')).not.toContainText(PERCENT_RESULT); // nothing run yet
    await runActive(page);
    await expect(page.getByRole('tabpanel')).toContainText(PERCENT_RESULT);

    await openFromRail(page, 'tip', 'Tip & Bill Splitter Calculator');
    await expect(page.getByRole('tabpanel')).not.toContainText(PERCENT_RESULT);

    await tab(page, 'Percentage Calculator').click();
    await expect(page.getByRole('tabpanel')).toContainText(PERCENT_RESULT);
  });

  test('⌘/Ctrl+K opens a tool in a new tab without leaving the Studio', async ({ page }) => {
    await freshStudio(page);
    await page.keyboard.press('Control+k');
    await expect(page.locator('input:focus')).toBeVisible(); // the palette focuses its input a moment after opening
    await page.keyboard.type('qr code');
    await page.keyboard.press('Enter');
    await expect(tab(page, 'QR Code Generator')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/\/studio$/);
  });

  test('reload restores the open tabs and the active tab', async ({ page }) => {
    await freshStudio(page);
    await openFromRail(page, 'percentage', 'Percentage Calculator');
    await openFromRail(page, 'qr code', 'QR Code Generator');
    await tab(page, 'Percentage Calculator').click();

    await page.reload();
    await expect(page.getByRole('tab')).toHaveCount(2);
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');
  });

  test('closing the active tab selects its neighbor; closing the last shows the empty state', async ({ page }) => {
    await freshStudio(page);
    await openFromRail(page, 'percentage', 'Percentage Calculator');
    await openFromRail(page, 'qr code', 'QR Code Generator');

    await page.getByRole('button', { name: 'Close QR Code Generator' }).click();
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: 'Close Percentage Calculator' }).click();
    await expect(page.getByRole('heading', { name: 'Nothing open yet' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Open Recipes/ })).toBeVisible();
  });

  test('Ctrl+Enter runs only the active tab, once', async ({ page }) => {
    await freshStudio(page);
    await openFromRail(page, 'percentage', 'Percentage Calculator');
    await openFromRail(page, 'loan payment', 'Loan Payment Calculator');
    await page.keyboard.press('Control+Enter');
    await expect(page.getByRole('tabpanel')).toContainText(/monthly|payment/i);

    const usage = await page.evaluate(() => JSON.parse(localStorage.getItem('banao_usage_v1') || '[]'));
    expect(usage).toHaveLength(1);
    expect(usage[0].usageCount).toBe(1);

    // the Percentage tab never ran: switching back shows no result yet
    await tab(page, 'Percentage Calculator').click();
    await expect(page.getByRole('tabpanel')).not.toContainText(PERCENT_RESULT);
  });

  test('Recipes opens the playbooks as a tab', async ({ page }) => {
    await freshStudio(page);
    await rail(page).getByRole('button', { name: 'Recipes' }).click();
    await expect(tab(page, 'Recipes')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toContainText(/Get paid for a project/);
  });

  test('opening a 9th tool keeps 8 tabs, evicts the oldest inactive one and keeps the active one', async ({ page }) => {
    const slugs = [
      'pdf-merger', 'pdf-compressor', 'image-compressor', 'percentage-calculator',
      'loan-payment-calculator', 'tip-bill-splitter-calculator', 'investment-compound-growth-calculator', 'qr-code-generator'
    ];
    const tabs = slugs.map((slug) => ({ id: `tool:${slug}`, kind: 'tool', slug }));
    await seedSavedState(page, { tabs, activeId: tabs[tabs.length - 1].id });
    await expect(page.getByRole('tab')).toHaveCount(8);

    await openFromRail(page, 'bmi', 'BMI Calculator');
    await expect(page.getByRole('tab')).toHaveCount(8);
    await expect(tab(page, 'BMI Calculator')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, 'PDF Merger')).toHaveCount(0);
  });

  test('corrupted or stale saved state never breaks the Studio', async ({ page }) => {
    await seedSavedState(page, '{bad json');
    await expect(page.getByRole('heading', { name: 'Nothing open yet' })).toBeVisible();

    await seedSavedState(page, {
      tabs: [
        { id: 'tool:does-not-exist', kind: 'tool', slug: 'does-not-exist' },
        { id: 'tool:percentage-calculator', kind: 'tool', slug: 'percentage-calculator' },
        { id: 'tool:percentage-calculator', kind: 'tool', slug: 'percentage-calculator' }
      ],
      activeId: 'tool:ghost'
    });
    await expect(page.getByRole('tab')).toHaveCount(1);
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: Alt+1 jumps to the first tab, Alt+W closes the active tab, arrows move between tabs', async ({ page }) => {
    await freshStudio(page);
    await openFromRail(page, 'percentage', 'Percentage Calculator');
    await openFromRail(page, 'qr code', 'QR Code Generator');

    await page.keyboard.press('Alt+1');
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');

    await tab(page, 'Percentage Calculator').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'QR Code Generator')).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('Alt+w');
    await expect(page.getByRole('tab')).toHaveCount(1);
    await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');
  });

  test('the rail search explains an empty result', async ({ page }) => {
    await freshStudio(page);
    await rail(page).getByPlaceholder('Search tools').fill('zzzzqqq');
    await expect(rail(page).getByText(/No tool matches/)).toBeVisible();
  });
});
