import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

/** A downloaded file is a real file: the invoice PDF that lands on disk starts like a PDF, ends like one, and opens. */
async function downloadAfterRun(page: Page) {
  await page.getByTestId('run-tool').filter({ visible: true }).first().click();
  const button = page.getByRole('button', { name: /download/i }).first();
  await expect(button).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const file = await download.path();
  expect(file).toBeTruthy();
  return { name: download.suggestedFilename(), bytes: fs.readFileSync(file!) };
}

for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 780 }]] as const) {
  test(`the invoice PDF that downloads is a real PDF (${label})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/tool/gst-vat-invoice-generator');
    await page.getByRole('button', { name: /Tech Consulting Invoice/ }).click(); // the form opens empty; fill it with the sample
    const { name, bytes } = await downloadAfterRun(page);
    expect(name).toMatch(/\.pdf$/);
    expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(bytes.subarray(-8).toString('latin1')).toContain('%%EOF');
    expect(bytes.length).toBeGreaterThan(800);
  });
}

test('an invoice typed the way people type it (a description with commas, a price with a rupee sign) downloads as a real PDF', async ({ page }) => {
  await page.goto('/tool/gst-vat-invoice-generator');
  await page.getByRole('button', { name: /Tech Consulting Invoice/ }).click();
  await page.getByLabel(/Line Items/).fill('Design, branding and print, 3, ₹4,500\nHosting, 1, 800');
  const { bytes } = await downloadAfterRun(page);
  expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(bytes.subarray(-8).toString('latin1')).toContain('%%EOF');
});

test('an invoice line with no price is refused with a message that names the line, and nothing downloads', async ({ page }) => {
  await page.goto('/tool/gst-vat-invoice-generator');
  await page.getByRole('button', { name: /Tech Consulting Invoice/ }).click();
  await page.getByLabel(/Line Items/).fill('Good line, 1, 100\nConsulting');
  await page.getByTestId('run-tool').filter({ visible: true }).first().click();
  await expect(page.getByText(/Line 2/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /download/i })).toHaveCount(0);
});
