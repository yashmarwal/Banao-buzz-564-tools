import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';
import { closeAll } from './gamehelpers';
import { day, makeTrip, tab } from './triphelpers';

/** The trip planner on a phone: nothing scrolls sideways, even with long unbroken text, and the controls are thumb-sized. */
const PHONE = { width: 390, height: 780 };
test.use({ actionTimeout: 10000 });
// On a phone, a too-wide page does not scroll sideways: the browser widens the page and zooms out. So compare with what the screen really shows.
const noSidewaysScroll = async (page: Page) => {
  const { over, wide } = await page.evaluate(() => {
    const width = window.visualViewport?.width ?? window.innerWidth;
    const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > width + 1).slice(0, 4)
      .map((el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.textContent ?? '').slice(0, 25)}"`);
    for (const el of document.querySelectorAll('body *')) {
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !['INPUT', 'TEXTAREA', 'SELECT', 'svg'].includes(el.tagName)) wide.push(`overflowing ${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).slice(0, 40)} "${(el.textContent ?? '').slice(0, 20)}" ${el.scrollWidth}>${el.clientWidth}`);
    }
    return { over: document.documentElement.scrollWidth - width, wide };
  });
  expect(over, `too wide: ${wide.join(' | ')}`).toBeLessThanOrEqual(1);
};

test('the trip planner fits a phone, with long text and every tab', async ({ browser }) => {
  const host = await person(browser, 'host', { viewport: PHONE });
  const long = 'W'.repeat(60); // no spaces: the worst case for wrapping
  const code = await makeTrip(host.page, { title: long, destination: long, name: long.slice(0, 30), days: 10 });
  expect(code).toMatch(/^[a-z2-9]{8}$/);
  await noSidewaysScroll(host.page);

  for (const name of ['Plan', 'Packing', 'Expenses', 'People']) {
    const t = tab(host.page, name);
    expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await t.tap();
    await expect(t).toHaveAttribute('aria-selected', 'true');
    await noSidewaysScroll(host.page);
  }

  await tab(host.page, 'Plan').tap();
  await host.page.getByRole('button', { name: 'Add a plan for day 1', exact: true }).tap();
  await host.page.getByLabel('What are you doing?').fill(long + long.slice(0, 20));
  await host.page.getByLabel('Where? (optional)').fill(long + long.slice(0, 20));
  await host.page.getByLabel('Note (optional)').fill(long.repeat(3));
  await host.page.getByRole('button', { name: 'Add to the plan' }).tap();
  await expect(day(host.page, 1)).toContainText('WWWW');
  await noSidewaysScroll(host.page);

  await tab(host.page, 'Expenses').tap();
  await host.page.getByLabel('What was it for?').fill(long);
  await host.page.getByLabel('Amount').fill('9999999999');
  await host.page.getByRole('button', { name: 'Add the expense' }).tap();
  await expect(host.page.getByRole('list', { name: 'Expenses' })).toContainText('9,99,99,99,999');
  await noSidewaysScroll(host.page);
  await closeAll([host]);
});

test('on a phone, two people share a packing list by tapping', async ({ browser }) => {
  const host = await person(browser, 'host', { viewport: PHONE });
  const guest = await person(browser, 'guest', { viewport: PHONE });
  const code = await makeTrip(host.page);
  await guest.page.goto(`/t/${code}`);
  await guest.page.getByLabel('Your name on this trip').fill('Guest');
  await guest.page.getByRole('button', { name: 'Join the trip' }).tap();
  await tab(host.page, 'Packing').tap();
  await host.page.getByLabel('Add something to pack').fill('Charger');
  await host.page.getByRole('button', { name: 'Add to the list' }).tap();
  await tab(guest.page, 'Packing').tap();
  const box = guest.page.getByRole('checkbox', { name: 'Charger' });
  await expect(box).toBeVisible({ timeout: 10000 });
  expect((await guest.page.locator('li', { has: box }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await box.tap();
  await expect(host.page.getByRole('checkbox', { name: 'Charger' })).toBeChecked({ timeout: 10000 });
  await noSidewaysScroll(guest.page);
  await closeAll([host, guest]);
});
