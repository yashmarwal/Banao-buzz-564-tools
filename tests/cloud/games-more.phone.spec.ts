import { test, expect, type Page } from '@playwright/test';
import { closeAll, startedRoom } from './gamehelpers';

/** The other three games on a phone: the board fits the screen, nothing scrolls sideways, and the controls are thumb-sized. */
const PHONE = { width: 390, height: 780 };
const noSidewaysScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

test('snakes & ladders fits a phone and the roll button is a comfortable tap', async ({ browser }) => {
  const { people: [host, guest] } = await startedRoom(browser, 'Snakes & Ladders', 2, PHONE);
  const board = host.page.getByRole('group', { name: 'Snakes and ladders board' });
  await expect(board).toBeVisible();
  const box = (await board.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(PHONE.width);
  expect(box.width).toBeGreaterThan(300);
  const roll = host.page.getByRole('button', { name: 'Roll the dice' });
  expect((await roll.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noSidewaysScroll(host.page);
  await roll.tap();
  await expect(guest.page.getByText(/Host rolled/)).toBeVisible({ timeout: 8000 });
  await noSidewaysScroll(guest.page);
  await closeAll([host, guest]);
});

test('ludo fits a phone and its token buttons are thumb-sized', async ({ browser }) => {
  const { code, people: [host, guest] } = await startedRoom(browser, 'Ludo', 2, PHONE);
  const board = host.page.getByRole('group', { name: 'Ludo board' });
  await expect(board).toBeVisible();
  expect((await board.boundingBox())!.width).toBeLessThanOrEqual(PHONE.width);
  await noSidewaysScroll(host.page);
  const { sql } = await import('./backend');
  await sql("insert into cloud_room_moves (room_id, seq, seat, kind, payload) values ($1, 1, 0, 'roll', '{\"v\":6}')", [code]);
  const choose = host.page.getByRole('button', { name: /^Move token 1/ });
  await expect(choose).toBeVisible({ timeout: 8000 });
  expect((await choose.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noSidewaysScroll(host.page);
  await choose.tap();
  await expect(guest.page.getByRole('img', { name: /Red token 1 of Host, 0 squares from its start/ })).toBeVisible({ timeout: 8000 });
  await closeAll([host, guest]);
});

test('chess fits a phone, squares are big enough to tap, and a move can be made by tapping', async ({ browser }) => {
  const { people: [host, guest] } = await startedRoom(browser, 'Chess', 2, PHONE);
  const board = host.page.getByRole('group', { name: 'Chess board' });
  await expect(board).toBeVisible();
  const box = (await board.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(PHONE.width);
  const squareBox = (await host.page.locator('button[aria-label^="e2,"]').boundingBox())!;
  expect(squareBox.width).toBeGreaterThanOrEqual(44);
  await noSidewaysScroll(host.page);
  await host.page.locator('button[aria-label^="e2,"]').tap();
  await host.page.locator('button[aria-label^="e4,"]').tap();
  await expect(guest.page.locator('button[aria-label^="e4,"]')).toHaveAttribute('aria-label', /white pawn/, { timeout: 8000 });
  await noSidewaysScroll(guest.page);
  await closeAll([host, guest]);
});
