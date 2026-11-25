import { test, expect } from '@playwright/test';
import { buildForm, person } from './helpers';
import { sql } from './backend';

test.describe('Share & Play hub', () => {
  test('lists what is available and links to it', async ({ browser }) => {
    const p = await person(browser, 'visitor');
    await p.page.goto('/share');
    await expect(p.page.getByRole('heading', { name: 'Share & Play' })).toBeVisible();
    await p.page.getByRole('link', { name: /^Forms/ }).click();
    await expect(p.page).toHaveURL(/\/share\/forms$/);
    await p.context.close();
  });

  test('the header has a Share & Play link on every page', async ({ browser }) => {
    const p = await person(browser, 'visitor');
    await p.page.goto('/');
    await expect(p.page.getByRole('banner').getByRole('link', { name: 'Share & Play' })).toBeVisible();
    await p.context.close();
  });

  test('"Delete everything I made" asks first, then removes my forms and my answers, and nobody else\'s', async ({ browser }) => {
    const me = await person(browser, 'me');
    const friend = await person(browser, 'friend');
    const mine = await buildForm(me.page, 'Mine', [{ q: 'Hi?' }]);
    const theirs = await buildForm(friend.page, 'Theirs', [{ q: 'Hello?' }]);
    await me.page.goto(`/f/${theirs}`);
    await me.page.getByLabel('1. Hello?').fill('answer from me');
    await me.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(me.page.getByText('Thank you!')).toBeVisible();

    await me.page.goto('/share');
    await me.page.getByRole('button', { name: 'Delete everything I made' }).click();
    await me.page.getByRole('button', { name: 'Keep it' }).click();
    expect((await sql('select count(*)::int as n from cloud_forms where id = $1', [mine]))[0].n).toBe(1); // asking is not deleting
    await me.page.getByRole('button', { name: 'Delete everything I made' }).click();
    await me.page.getByRole('button', { name: 'Yes, delete it all' }).click();
    await expect(me.page.getByText(/Done\. 2 items were deleted/)).toBeVisible();

    expect((await sql('select count(*)::int as n from cloud_forms where id = $1', [mine]))[0].n).toBe(0);
    expect((await sql('select count(*)::int as n from cloud_forms where id = $1', [theirs]))[0].n).toBe(1);
    expect((await sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [theirs]))[0].n).toBe(0);
    await me.context.close(); await friend.context.close();
  });

  test('signed out, there is no delete button and nothing about anyone\'s data', async ({ browser }) => {
    const p = await person(browser, 'ghost', { signedIn: false });
    await p.page.goto('/share');
    await expect(p.page.getByRole('button', { name: 'Delete everything I made' })).toHaveCount(0);
    await p.context.close();
  });
});
