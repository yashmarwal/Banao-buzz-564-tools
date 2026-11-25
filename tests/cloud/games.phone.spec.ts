import { test, expect } from '@playwright/test';
import { person } from './helpers';
import { hostGame, joinGame } from './gamehelpers';

/** Games on a phone: the lobby, the waiting room and a board that fits the screen with comfortable squares. */
test('hosting, joining and playing tic-tac-toe works at phone width', async ({ browser }) => {
  const size = { width: 390, height: 780 };
  const host = await person(browser, 'host', { viewport: size });
  const guest = await person(browser, 'guest', { viewport: size });
  const noSidewaysScroll = async (page: import('@playwright/test').Page) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

  await host.page.goto('/share/games');
  await noSidewaysScroll(host.page);
  const code = await hostGame(host.page, 'Tic-tac-toe', 'Asha');
  await noSidewaysScroll(host.page);
  await joinGame(guest.page, code, 'Ravi');
  await host.page.getByRole('button', { name: 'Start the game' }).click();

  const square = host.page.getByRole('button', { name: 'Row 2, column 2: empty' });
  await expect(square).toBeVisible();
  const box = (await square.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(80);
  expect(box.height).toBeGreaterThanOrEqual(80);
  await noSidewaysScroll(host.page);
  await square.tap();
  await expect(guest.page.getByRole('button', { name: 'Row 2, column 2: X' })).toBeVisible({ timeout: 8000 });
  await noSidewaysScroll(guest.page);
  await host.context.close(); await guest.context.close();
});
