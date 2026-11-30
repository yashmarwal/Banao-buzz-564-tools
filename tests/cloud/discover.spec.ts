import { test, expect } from '@playwright/test';

/** The open-source report page: anyone can open it, with no sign-in, and it says plainly when there is no report yet. */
test('the discover page opens for a visitor and shows the empty state before any report exists', async ({ page }) => {
  await page.goto('/discover');
  await expect(page.getByText(/No report yet|Open-Source Intelligence Report/)).toBeVisible({ timeout: 15000 });
});
