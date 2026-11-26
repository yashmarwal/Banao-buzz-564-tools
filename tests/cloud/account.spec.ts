import { test, expect } from '@playwright/test';
import { person } from './helpers';
import { callAs, sql } from './backend';
import { closeAll } from './gamehelpers';

/** Deleting your own account, end to end, against the real database rules. */
const exists = async (id: string) => (await sql('select count(*)::int as n from auth.users where id = $1', [id]))[0].n === 1;

async function fill(user: Awaited<ReturnType<typeof person>>['user'], slug: string) {
  await callAs(user, 'save_landing', { p: { slug, name: 'Doomed Shop', tagline: 't', description: 'd', email: 'a@b.co', whatsapp: '' } });
  await callAs(user, 'set_landing_live', { p_live: true });
  await callAs(user, 'submit_review', { p_stars: 2 });
  await callAs(user, 'create_form', { p_title: 'Doomed form', p_questions: [{ q: 'Q?', kind: 'short' }] });
}

test('the account page shows who you are and what is kept, and asks you to type the words before it will delete', async ({ browser }) => {
  const me = await person(browser, 'me');
  await me.page.goto('/account');
  await expect(me.page.getByRole('heading', { name: 'Your account', level: 1 })).toBeVisible();
  await expect(me.page.getByText(me.user.email)).toBeVisible();
  await expect(me.page.getByRole('heading', { name: 'What we keep about you' })).toBeVisible();

  await me.page.getByRole('button', { name: /^Delete my account/ }).click();
  const dialog = me.page.getByRole('alertdialog', { name: 'Delete my account' });
  const go = dialog.getByRole('button', { name: 'Delete my account forever' });
  await expect(go).toBeDisabled();
  await dialog.getByLabel(/Type .* to confirm/).fill('delete me');
  await expect(go).toBeDisabled();
  await dialog.getByLabel(/Type .* to confirm/).fill('delete my account');
  await expect(go).toBeEnabled();

  await dialog.getByRole('button', { name: 'Keep my account' }).click(); // asking is not deleting
  await expect(me.page.getByRole('alertdialog')).toHaveCount(0);
  expect(await exists(me.user.id)).toBe(true);
  await closeAll([me]);
});

test('deleting removes the account, the landing page, the star and everything made, signs you out, and touches nobody else', async ({ browser }) => {
  const goner = await person(browser, 'goner');
  const stayer = await person(browser, 'stayer');
  const g = `gone-${Date.now().toString(36)}`;
  const s = `stay-${Date.now().toString(36)}`;
  await fill(goner.user, g);
  await fill(stayer.user, s);
  const starsBefore = (await sql('select coalesce(sum(total),0)::int as n from reviews'))[0].n;

  await goner.page.goto('/account');
  await goner.page.getByRole('button', { name: /^Delete my account/ }).click();
  await goner.page.getByLabel(/Type .* to confirm/).fill('Delete My Account'); // capitals are fine
  await goner.page.getByRole('button', { name: 'Delete my account forever' }).click();
  await expect(goner.page.getByRole('heading', { name: 'Your account has been deleted' })).toBeVisible();

  expect(await exists(goner.user.id)).toBe(false);
  expect((await sql('select count(*)::int as n from profiles where id = $1', [goner.user.id]))[0].n).toBe(0);
  expect((await sql('select count(*)::int as n from cloud_landings where slug = $1', [g]))[0].n).toBe(0);
  expect((await sql('select count(*)::int as n from cloud_forms where owner = $1', [goner.user.id]))[0].n).toBe(0);
  expect((await sql('select coalesce(sum(total),0)::int as n from reviews'))[0].n).toBe(starsBefore - 1);

  // everyone else is untouched, and the public page of the deleted person is gone while the other one still shows
  expect(await exists(stayer.user.id)).toBe(true);
  expect((await sql('select count(*)::int as n from cloud_landings where slug = $1', [s]))[0].n).toBe(1);
  const visitor = await person(browser, 'visitor', { signedIn: false });
  expect((await visitor.page.goto(`/s/${g}`))!.status()).toBe(404);
  expect((await visitor.page.goto(`/s/${s}`))!.status()).toBe(200);

  // the browser is signed out and what the site saved on this device is gone
  await goner.page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(goner.page.getByRole('button', { name: /Sign in/ }).first()).toBeVisible();
  expect(await goner.page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('banao_') && k !== 'banao_supabase_auth_token'))).toEqual([]);
  await closeAll([goner, stayer, visitor]);
});

test('signed out, the account page asks you to sign in and shows nothing about anyone', async ({ browser }) => {
  const ghost = await person(browser, 'ghost', { signedIn: false });
  await ghost.page.goto('/account');
  await expect(ghost.page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
  await expect(ghost.page.getByRole('button', { name: /^Delete my account/ })).toHaveCount(0);
  await closeAll([ghost]);
});

test('the account link is in the header only when signed in', async ({ browser }) => {
  const me = await person(browser, 'me');
  await me.page.setViewportSize({ width: 1280, height: 720 });
  await me.page.goto('/');
  await me.page.getByRole('banner').getByRole('button', { name: /^Your account menu/ }).click(); // the avatar opens the menu
  await expect(me.page.getByRole('menuitem', { name: 'Your account' })).toBeVisible();
  await expect(me.page.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  await closeAll([me]);
  const ghost = await person(browser, 'ghost', { signedIn: false });
  await ghost.page.setViewportSize({ width: 1280, height: 720 });
  await ghost.page.goto('/');
  await expect(ghost.page.getByRole('link', { name: 'Your account' })).toHaveCount(0);
  await expect(ghost.page.getByRole('button', { name: /^Your account menu/ })).toHaveCount(0);
  await closeAll([ghost]);
});

test('you can pick an avatar: it is remembered after a reload and shown in the account menu', async ({ browser }) => {
  const me = await person(browser, 'me');
  await me.page.setViewportSize({ width: 1280, height: 720 });
  await me.page.goto('/account#avatar');
  await me.page.getByRole('radio', { name: 'Frog' }).click();
  await expect(me.page.getByRole('radio', { name: 'Frog' })).toHaveAttribute('aria-checked', 'true');
  await me.page.reload();
  await expect(me.page.getByRole('radio', { name: 'Frog' })).toHaveAttribute('aria-checked', 'true');
  await me.page.getByRole('banner').getByRole('button', { name: /^Your account menu/ }).click();
  await expect(me.page.getByRole('menuitem', { name: /Change avatar/ })).toContainText('Frog');
  await me.page.keyboard.press('Escape');
  await expect(me.page.getByRole('menuitem', { name: 'Sign out' })).toHaveCount(0);
  await closeAll([me]);
});

test('on a phone the signed-in header is search, avatar and menu, and nothing spills sideways', async ({ browser }) => {
  const me = await person(browser, 'me', { viewport: { width: 360, height: 700 } });
  await me.page.goto('/');
  const header = me.page.getByRole('banner');
  await expect(header.getByRole('button', { name: /^Your account menu/ })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Search tools' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Toggle navigation menu' })).toBeVisible();
  await header.getByRole('button', { name: /^Your account menu/ }).click();
  const menu = me.page.getByRole('menu', { name: 'Your account' });
  await expect(menu).toBeVisible();
  const box = (await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(await me.page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);
  await closeAll([me]);
});

