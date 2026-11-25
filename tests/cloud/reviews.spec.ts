import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';
import { sql } from './backend';
import { closeAll } from './gamehelpers';

/** The star rating pop-up against the real database rules: one rating per account, counts that always match. */
test.describe.configure({ mode: 'serial' }); // they share one small counter table, so exact numbers need one test at a time

const TOOL = '/tool/mortgage-amortization-calculator';
const popup = (page: Page) => page.getByRole('dialog', { name: 'How was that?' });
const counts = async () => Object.fromEntries((await sql('select stars, total::int as total from reviews order by stars')).map((r) => [r.stars, r.total]));
const mine = async (id: string) => (await sql('select review_stars from profiles where id = $1', [id]))[0]?.review_stars ?? null;

async function openPopup(page: Page) {
  await page.goto(TOOL);
  await page.getByRole('button', { name: /^(Calculate|Run Tool)$/ }).first().click();
  await expect(popup(page)).toBeVisible({ timeout: 8000 });
}

test('a star is saved at once, counted once, and changing it moves it', async ({ browser }) => {
  const a = await person(browser, 'rater');
  const before = await counts();
  await openPopup(a.page);
  await popup(a.page).getByRole('button', { name: '4 stars' }).click();
  await expect(popup(a.page).getByRole('status').filter({ hasText: 'Your 4-star rating was saved' })).toBeVisible();
  expect(await mine(a.user.id)).toBe(4);
  expect(await counts()).toEqual({ ...before, 4: before[4] + 1 });

  await popup(a.page).getByRole('button', { name: '4 stars' }).click(); // the same again: still one
  await expect(popup(a.page).getByRole('status').filter({ hasText: '4-star' })).toBeVisible();
  expect((await counts())[4]).toBe(before[4] + 1);

  await popup(a.page).getByRole('button', { name: '2 stars' }).click(); // a change of mind
  await expect(popup(a.page).getByRole('status').filter({ hasText: '2-star' })).toBeVisible();
  expect(await mine(a.user.id)).toBe(2);
  expect(await counts()).toEqual({ ...before, 2: before[2] + 1 });
  await closeAll([a]);
});

test('different people add up; closing the pop-up without a star changes nothing', async ({ browser }) => {
  const before = await counts();
  const x = await person(browser, 'x');
  const y = await person(browser, 'y');
  const skip = await person(browser, 'skip');
  await openPopup(x.page);
  await popup(x.page).getByRole('button', { name: '5 stars' }).click();
  await expect(popup(x.page).getByRole('status').filter({ hasText: '5-star' })).toBeVisible();
  await openPopup(y.page);
  await popup(y.page).getByRole('button', { name: '5 stars' }).click();
  await expect(popup(y.page).getByRole('status').filter({ hasText: '5-star' })).toBeVisible();
  await openPopup(skip.page);
  await popup(skip.page).getByRole('button', { name: 'Not now' }).click();
  expect(await counts()).toEqual({ ...before, 5: before[5] + 2 });
  expect(await mine(skip.user.id)).toBeNull();
  const total = (await sql('select coalesce(sum(total),0)::int as n from reviews'))[0].n;
  expect(total).toBe((await sql('select count(*)::int as n from profiles where review_stars is not null'))[0].n);
  await closeAll([x, y, skip]);
});

test('once rated, the pop-up stays away the next time (a month), and nothing about the tool is stored', async ({ browser }) => {
  const a = await person(browser, 'again');
  await openPopup(a.page);
  await popup(a.page).getByRole('button', { name: '3 stars' }).click();
  await expect(popup(a.page).getByRole('status').filter({ hasText: '3-star' })).toBeVisible();
  // tomorrow, after another task: not asked again
  await a.page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('banao_review_v1') || '{}');
    const d = new Date(Date.now() - 86_400_000);
    const p = (n: number) => String(n).padStart(2, '0');
    raw.lastAsked = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    localStorage.setItem('banao_review_v1', JSON.stringify(raw));
  });
  await a.page.reload();
  await a.page.getByRole('button', { name: /^(Calculate|Run Tool)$/ }).first().click();
  await a.page.waitForTimeout(3800);
  await expect(popup(a.page)).toHaveCount(0);
  // the database holds no record of which tools anyone used
  expect((await sql("select count(*)::int as n from information_schema.tables where table_schema='public' and table_name in ('user_feature_usage','user_tool_usage')"))[0].n).toBe(0);
  await closeAll([a]);
});
