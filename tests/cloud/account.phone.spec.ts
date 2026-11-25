import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';
import { closeAll } from './gamehelpers';

/** The account page on a phone (runs in the phone project, with touch). */
const noSidewaysScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

test('on a phone: the page fits, the buttons are thumb-sized, and the phone Studio panel links to it', async ({ browser }) => {
  const me = await person(browser, 'me', { viewport: { width: 390, height: 780 } });
  await me.page.goto('/account');
  await noSidewaysScroll(me.page);
  const open = me.page.getByRole('button', { name: /^Delete my account/ });
  expect((await open.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await open.tap();
  expect((await me.page.getByRole('button', { name: 'Delete my account forever' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect((await me.page.getByLabel(/Type .* to confirm/).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noSidewaysScroll(me.page);

  await me.page.goto('/studio');
  await me.page.getByRole('button', { name: 'Control panel' }).first().tap();
  await me.page.getByRole('dialog', { name: 'Control panel' }).getByRole('link', { name: /^Your account/ }).tap();
  await expect(me.page).toHaveURL(/\/account$/);
  await closeAll([me]);
});
