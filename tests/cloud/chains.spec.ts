import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';

/**
 * Chains, for a signed-in person on a desktop: build a two-step chain (a calculation whose result goes into a word
 * counter), run it, see each step's result, save it to the account, come back later and find it there.
 */
const rail = (page: Page) => page.getByRole('complementary', { name: 'Tool library' });

test('build, run and save a chain; it is still there after a reload', async ({ browser }) => {
  const { page } = await person(browser, 'Chains', { viewport: { width: 1440, height: 900 } });
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/studio');
  await rail(page).getByRole('button', { name: 'Recipes' }).click();

  const chains = page.getByRole('region', { name: 'Your chains' });
  await expect(chains).toBeVisible();
  await chains.getByRole('button', { name: 'New chain' }).click();
  await chains.getByLabel('Name this chain').fill('Calc then count');

  await chains.getByLabel('Add a step').selectOption({ label: 'Percentage Calculator' });
  await chains.getByRole('button', { name: 'Add step' }).click();
  await chains.getByLabel('Add a step').selectOption({ label: 'Word & Character Counter' });
  await chains.getByRole('button', { name: 'Add step' }).click();

  await chains.getByRole('button', { name: 'Run the chain' }).click();
  const statuses = chains.getByRole('status').filter({ hasText: /Done|cannot|works on|failed|needs/ });
  await expect(statuses).toHaveCount(2, { timeout: 20000 });
  await expect(statuses.nth(0)).toContainText('Done');
  await expect(statuses.nth(1)).toContainText('Done');

  await chains.getByRole('button', { name: 'Save chain' }).click();
  await expect(chains.getByRole('status').filter({ hasText: 'Saved to your account.' })).toBeVisible();

  await page.reload();
  await rail(page).getByRole('button', { name: 'Recipes' }).click();
  const back = page.getByRole('region', { name: 'Your chains' });
  await expect(back.getByRole('button', { name: /^Calc then count/ })).toBeVisible();

  // tidy up: delete it again
  await back.getByRole('button', { name: 'Delete Calc then count' }).click();
  await expect(back.getByRole('button', { name: /^Calc then count/ })).toHaveCount(0);
});
