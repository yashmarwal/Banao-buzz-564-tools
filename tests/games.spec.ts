import { test, expect, type Page } from '@playwright/test';

/**
 * 2048 the way a player expects it: swipe the board, arrow keys, a real game over, and the game is still there after
 * a refresh. Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 420, height: 900 } });

const SAVE_KEY = 'banao.2048.v1';
const board = (page: Page) => page.getByRole('application', { name: /2048 board/ });
const open = async (page: Page) => {
  await page.goto('/tool/2048-offline-puzzle-game');
  await expect(board(page)).toBeVisible();
};
const tiles = async (page: Page) => (await board(page).innerText()).split('\n').filter(Boolean).join(',');

async function swipe(page: Page, dx: number, dy: number) {
  const box = (await board(page).boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 });
  await page.mouse.move(x + dx, y + dy, { steps: 3 });
  await page.mouse.up();
}

test('a new game starts with two tiles and no setting to fiddle with', async ({ page }) => {
  await page.evaluate(() => localStorage.clear()).catch(() => {});
  await open(page);
  expect((await tiles(page)).split(',').length).toBe(2);
  await expect(page.getByTestId('score-2048')).toHaveText('0');
  await expect(page.getByText('Game Action')).toHaveCount(0); // an engine detail, not a choice for a player
});

test('swiping the board slides the tiles, in any direction', async ({ page }) => {
  await open(page);
  let moved = 0;
  for (const [dx, dy] of [[-120, 0], [120, 0], [0, -120], [0, 120]]) {
    const before = await tiles(page);
    await swipe(page, dx, dy);
    if ((await tiles(page)) !== before) moved++;
  }
  expect(moved).toBeGreaterThanOrEqual(3); // a swipe the board cannot use (tiles already at that edge) changes nothing
});

test('a tap on the board is not a move, and arrow keys and WASD work', async ({ page }) => {
  await open(page);
  const start = await tiles(page);
  const box = (await board(page).boundingBox())!;
  await page.mouse.click(box.x + 40, box.y + 40);
  expect(await tiles(page)).toBe(start);
  let changed = false;
  for (const key of ['ArrowLeft', 'ArrowDown', 'a', 'w', 'ArrowRight']) {
    await page.keyboard.press(key);
    if ((await tiles(page)) !== start) { changed = true; break; }
  }
  expect(changed).toBe(true);
});

test('undo takes back one move, and New game starts over', async ({ page }) => {
  await open(page);
  const start = await tiles(page);
  for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) {
    await page.keyboard.press(key);
    if ((await tiles(page)) !== start) break;
  }
  expect(await tiles(page)).not.toBe(start);
  await page.getByRole('button', { name: 'Undo move' }).click();
  expect(await tiles(page)).toBe(start);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByTestId('score-2048')).toHaveText('0');
});

test('the game is still there after a refresh', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 6; i++) await page.keyboard.press(['ArrowLeft', 'ArrowUp'][i % 2]);
  const before = await tiles(page);
  await page.reload();
  await expect(board(page)).toBeVisible();
  expect(await tiles(page)).toBe(before);
});

test('when no move is left it says so, and Try again starts a new game', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ grid: [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]], score: 120, best: 500, keepGoing: false })), SAVE_KEY);
  await open(page);
  await expect(page.getByText('No moves left')).toBeVisible();
  await expect(page.getByTestId('score-2048')).toHaveText('120');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('No moves left')).toHaveCount(0);
  await expect(page.getByTestId('score-2048')).toHaveText('0');
});

test('reaching 2048 is celebrated, and Keep going lets the player carry on', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ grid: [[2048, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 20000, best: 20000, keepGoing: false })), SAVE_KEY);
  await open(page);
  await expect(page.getByText('You made 2048!')).toBeVisible();
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(page.getByText('You made 2048!')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(board(page)).toBeVisible();
});
