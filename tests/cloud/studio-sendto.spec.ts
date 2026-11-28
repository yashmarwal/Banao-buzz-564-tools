import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';

/**
 * "Send to…" on a finished result, on a desktop with motion on. The result panel animates in; a menu drawn inside an
 * animated panel used to be placed against that panel and land off-screen, so the button looked dead.
 */
test.use({ reducedMotion: 'no-preference' });

const rail = (page: Page) => page.getByRole('complementary', { name: 'Tool library' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name });

test('Send to… opens a menu that is on screen and can be clicked, with motion on', async ({ browser }) => {
  const { page } = await person(browser, 'SendTo', { viewport: { width: 1440, height: 900 } });
  await page.goto('/studio');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/studio');
  await expect(rail(page)).toBeVisible();
  await rail(page).getByPlaceholder('Search tools').fill('percentage');
  await rail(page).getByRole('button', { name: 'Percentage Calculator', exact: true }).first().click();
  await expect(tab(page, 'Percentage Calculator')).toHaveAttribute('aria-selected', 'true');
  await rail(page).getByPlaceholder('Search tools').fill('');
  await page.getByRole('tabpanel').getByRole('button', { name: '15% of 200' }).first().click();
  await page.getByRole('tabpanel').getByRole('button', { name: /^(Calculate|Convert|Generate|Format)$/ }).first().click();
  await expect(page.getByText(/15% of 200 is 30/).last()).toBeVisible({ timeout: 15000 });

  await page.getByRole('tabpanel').getByRole('button', { name: 'Send to…' }).click();
  const menu = page.getByRole('menu', { name: 'Send to a tool' });
  await expect(menu).toBeVisible();
  await page.waitForTimeout(400); // let the menu's own entrance finish before measuring

  const box = await menu.boundingBox();
  const { w, h } = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  expect(box, 'menu has a place on the page').not.toBeNull();
  expect(box!.x, 'menu starts inside the window').toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width, 'menu ends inside the window').toBeLessThanOrEqual(w);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(h);

  // the spot in the middle of the menu is the menu itself, so a click there reaches it
  const onTop = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    return !!el?.closest('[role="menu"][aria-label="Send to a tool"]');
  }, { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
  expect(onTop, 'nothing covers the menu').toBe(true);

  await menu.getByRole('menuitem').first().click();
  await expect(menu).toHaveCount(0);
});
