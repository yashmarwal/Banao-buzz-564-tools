import { test, expect } from '@playwright/test';
import { person, type Person } from './helpers';
import { callAs, newUser, sql } from './backend';
import { closeAll } from './gamehelpers';
import { day, joinTrip, makeTrip, problem, tab } from './triphelpers';

/** The trip planner, end to end: two or more signed-in people in different windows, the real database rules underneath. */

test.describe('trip planner', () => {
  test('someone plans a trip, adds, changes and deletes a plan, and the days carry real dates', async ({ browser }) => {
    const host = await person(browser, 'host');
    await makeTrip(host.page);
    await expect(host.page.getByRole('heading', { name: 'Goa with the gang', level: 2 })).toBeVisible();
    await expect(day(host.page, 1)).toContainText(/30 Mar/);
    await expect(day(host.page, 3)).toContainText(/1 Apr/);
    await expect(host.page.getByRole('group', { name: /^Day 4/ })).toHaveCount(0);

    await host.page.getByRole('button', { name: 'Add a plan for day 1' }).click();
    await host.page.getByLabel('What are you doing?').fill('Beach');
    await host.page.getByLabel('Time (optional)').fill('09:30');
    await host.page.getByLabel('Where? (optional)').fill('Calangute');
    await host.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(day(host.page, 1)).toContainText('Beach');
    await expect(day(host.page, 1)).toContainText('09:30');
    await expect(day(host.page, 1)).toContainText('Calangute');

    await host.page.getByRole('button', { name: 'Change Beach' }).click();
    await host.page.getByLabel('What are you doing?').fill('Beach and lunch');
    await host.page.getByLabel('Day', { exact: true }).selectOption('2');
    await host.page.getByRole('button', { name: 'Save the change' }).click();
    await expect(day(host.page, 2)).toContainText('Beach and lunch');
    await expect(day(host.page, 1)).not.toContainText('Beach');

    await host.page.getByRole('button', { name: 'Delete Beach and lunch' }).click();
    await expect(day(host.page, 2)).toContainText('Nothing planned yet');
    await host.context.close();
  });

  test('a plan is checked before it is sent, and the screen says what to fix', async ({ browser }) => {
    const host = await person(browser, 'host');
    await makeTrip(host.page);
    await host.page.getByRole('button', { name: 'Add a plan for day 1' }).click();
    await host.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(problem(host.page)).toContainText(/Say what you are doing/);
    await host.page.getByLabel('What are you doing?').fill('x'.repeat(81));
    await host.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(problem(host.page)).toContainText(/up to 80 characters/);
    await host.context.close();
  });

  test('the invite link shows a stranger only the title, and joining shows everything; changes reach the other window by themselves', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await makeTrip(host.page, { title: 'Manali' });
    await host.page.getByRole('button', { name: 'Add a plan for day 1' }).click();
    await host.page.getByLabel('What are you doing?').fill('Secret snow plan');
    await host.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(day(host.page, 1)).toContainText('Secret snow plan');

    await guest.page.goto(`/t/${code}`);
    await expect(guest.page.getByRole('heading', { name: /Join the trip: Manali/ })).toBeVisible();
    await expect(guest.page.getByText('1 person so far')).toBeVisible();
    expect(await guest.page.content()).not.toContain('Secret snow plan'); // not before joining
    await guest.page.getByLabel('Your name on this trip').fill('Guest');
    await guest.page.getByRole('button', { name: 'Join the trip' }).click();
    await expect(day(guest.page, 1)).toContainText('Secret snow plan');

    await guest.page.getByRole('button', { name: 'Add a plan for day 2' }).click();
    await guest.page.getByLabel('What are you doing?').fill('Snow walk');
    await guest.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(day(host.page, 2)).toContainText('Snow walk', { timeout: 10000 }); // arrives without a reload

    await tab(host.page, 'People').click();
    await expect(host.page.getByRole('list', { name: 'People on this trip' })).toContainText('Guest');
    await closeAll([host, guest]);
  });

  test('the packing list is shared: one person adds, the other ticks it, and both see it', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await makeTrip(host.page);
    await joinTrip(guest.page, code, 'Guest');
    await tab(host.page, 'Packing').click();
    await host.page.getByLabel('Add something to pack').fill('Sunscreen');
    await host.page.getByRole('button', { name: 'Add to the list' }).click();
    await expect(host.page.getByRole('checkbox', { name: 'Sunscreen' })).not.toBeChecked();

    await tab(guest.page, 'Packing').click();
    const theirs = guest.page.getByRole('checkbox', { name: 'Sunscreen' });
    await expect(theirs).toBeVisible({ timeout: 10000 });
    await theirs.check();
    await expect(host.page.getByRole('checkbox', { name: 'Sunscreen' })).toBeChecked({ timeout: 10000 });
    await expect(host.page.getByText('1 of 1 packed')).toBeVisible();

    await host.page.getByRole('button', { name: 'Remove Sunscreen' }).click();
    await expect(host.page.getByRole('checkbox', { name: 'Sunscreen' })).toHaveCount(0);
    await closeAll([host, guest]);
  });

  test('expenses are split equally, to the unit, and the screen says who pays whom', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await makeTrip(host.page);
    await joinTrip(guest.page, code, 'Guest');
    await tab(host.page, 'Expenses').click();
    await expect(host.page.getByText('No expenses yet.')).toBeVisible();

    await host.page.getByLabel('What was it for?').fill('Dinner');
    await host.page.getByLabel('Amount').fill('12.5');
    await host.page.getByRole('button', { name: 'Add the expense' }).click();
    await expect(problem(host.page)).toContainText(/whole number/);
    await host.page.getByLabel('Amount').fill('300');
    await host.page.getByRole('button', { name: 'Add the expense' }).click();
    await expect(host.page.getByRole('list', { name: 'Expenses' })).toContainText('₹300');
    await expect(host.page.getByRole('list', { name: 'Payments to settle up' })).toContainText('Guest pays Host ₹150');

    await tab(guest.page, 'Expenses').click();
    await expect(guest.page.getByRole('list', { name: 'Payments to settle up' })).toContainText('Guest pays Host ₹150', { timeout: 10000 });

    // the guest pays for something too: it evens out
    await guest.page.getByLabel('What was it for?').fill('Taxi');
    await guest.page.getByLabel('Amount').fill('300');
    await guest.page.getByLabel('Who paid?').selectOption({ label: 'Guest (you)' });
    await guest.page.getByRole('button', { name: 'Add the expense' }).click();
    await expect(guest.page.getByText(/Everyone is settled up/)).toBeVisible();
    await closeAll([host, guest]);
  });

  test('someone who paid for something cannot walk away from it; after it is deleted they can leave', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await makeTrip(host.page);
    await joinTrip(guest.page, code, 'Guest');
    await tab(host.page, 'Expenses').click();
    await host.page.getByLabel('What was it for?').fill('Dinner');
    await host.page.getByLabel('Amount').fill('200');
    await host.page.getByRole('button', { name: 'Add the expense' }).click();
    await expect(host.page.getByRole('list', { name: 'Expenses' })).toContainText('Dinner');

    await tab(guest.page, 'People').click();
    await guest.page.getByRole('button', { name: 'Leave the trip' }).click();
    await guest.page.getByRole('button', { name: 'Yes, leave' }).click();
    await expect(problem(guest.page)).toContainText(/part of an expense/);
    expect((await sql('select count(*)::int as n from cloud_trip_members where trip_id = $1', [code]))[0].n).toBe(2);

    await host.page.getByRole('button', { name: 'Delete Dinner' }).click();
    await host.page.getByRole('button', { name: 'Keep it' }).click(); // asking is not deleting
    await expect(host.page.getByRole('list', { name: 'Expenses' })).toContainText('Dinner');
    await host.page.getByRole('button', { name: 'Delete Dinner' }).click();
    await host.page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(host.page.getByText('No expenses yet.').first()).toBeVisible();

    await guest.page.getByRole('button', { name: 'Leave the trip' }).click();
    await guest.page.getByRole('button', { name: 'Yes, leave' }).click();
    await expect(guest.page).toHaveURL(/\/share\/trips$/);
    await expect(guest.page.getByRole('list', { name: 'Your trips' }).getByRole('listitem')).toHaveCount(0);
    expect((await sql('select count(*)::int as n from cloud_trip_members where trip_id = $1', [code]))[0].n).toBe(1);
    await closeAll([host, guest]);
  });

  test('only the maker can change the details, a trip cannot shrink below a planned day, and deleting removes it for everyone', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await makeTrip(host.page, { days: 3 });
    await joinTrip(guest.page, code, 'Guest');
    await tab(guest.page, 'People').click();
    await expect(guest.page.getByRole('button', { name: 'Save the details' })).toHaveCount(0);
    await expect(guest.page.getByRole('button', { name: 'Delete the trip' })).toHaveCount(0);

    await host.page.getByRole('button', { name: 'Add a plan for day 3' }).click();
    await host.page.getByLabel('What are you doing?').fill('Flight home');
    await host.page.getByRole('button', { name: 'Add to the plan' }).click();
    await expect(day(host.page, 3)).toContainText('Flight home');

    await tab(host.page, 'People').click();
    await host.page.getByLabel('How many days?').selectOption('2');
    await host.page.getByRole('button', { name: 'Save the details' }).click();
    await expect(problem(host.page)).toContainText(/shorten/);

    await host.page.getByLabel('How many days?').selectOption('4');
    await host.page.getByLabel('Trip title').fill('Goa, longer');
    await host.page.getByRole('button', { name: 'Save the details' }).click();
    await expect(host.page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
    await expect(host.page.getByRole('heading', { name: 'Goa, longer', level: 2 })).toBeVisible();
    await expect(guest.page.getByRole('heading', { name: 'Goa, longer', level: 2 })).toBeVisible({ timeout: 10000 });

    await host.page.getByRole('button', { name: 'Delete the trip' }).click();
    await host.page.getByRole('button', { name: 'Keep it' }).click();
    await expect(host.page.getByRole('heading', { name: 'Goa, longer', level: 2 })).toBeVisible();
    await host.page.getByRole('button', { name: 'Delete the trip' }).click();
    await host.page.getByRole('button', { name: 'Yes, delete it' }).click();
    await expect(host.page).toHaveURL(/\/share\/trips$/);
    await expect(guest.page.getByText('Not found')).toBeVisible({ timeout: 10000 });
    expect((await sql('select count(*)::int as n from cloud_trips where id = $1', [code]))[0].n).toBe(0);
    await closeAll([host, guest]);
  });

  test('a person can keep two trips, the button says so, and the screen checks the title first', async ({ browser }) => {
    const host = await person(browser, 'host');
    for (const t of ['One', 'Two']) await callAs(host.user, 'create_trip', { p_title: t, p_destination: '', p_start: '', p_days: 2, p_currency: '', p_name: 'Host' });
    await host.page.goto('/share/trips');
    await expect(host.page.getByRole('button', { name: 'Plan a trip' })).toBeDisabled();
    await expect(host.page.getByText('2 of 2 trips you made')).toBeVisible();
    await expect(host.page.getByRole('list', { name: 'Your trips' }).getByRole('listitem')).toHaveCount(2);

    const fresh = await person(browser, 'fresh');
    await fresh.page.goto('/share/trips');
    await fresh.page.getByRole('button', { name: 'Plan a trip' }).click();
    await fresh.page.getByLabel('Your name on this trip').fill('Fresh');
    await fresh.page.getByRole('button', { name: 'Create the trip' }).click();
    await expect(problem(fresh.page)).toContainText(/title/);
    await expect(fresh.page).toHaveURL(/\/share\/trips$/);
    await closeAll([host, fresh]);
  });

  test('a trip holds ten people; the eleventh is told it is full and sees nothing', async ({ browser }) => {
    const host = await person(browser, 'host');
    const { body: { code } } = await callAs(host.user, 'create_trip', { p_title: 'Big trip', p_destination: '', p_start: '', p_days: 1, p_currency: '', p_name: 'Host' });
    for (let i = 1; i < 10; i++) await callAs(await newUser(`m${i}`), 'join_trip', { p_code: code, p_name: `Member ${i}` });
    const late = await person(browser, 'late');
    await late.page.goto(`/t/${code}`);
    await expect(late.page.getByText(/already has 10 people/)).toBeVisible();
    await expect(late.page.getByRole('button', { name: 'Join the trip' })).toHaveCount(0);
    await closeAll([host, late]);
  });

  test('signed out, the trip page asks to sign in and shows nothing of the trip', async ({ browser }) => {
    const host = await person(browser, 'host');
    const code = await makeTrip(host.page, { title: 'Private trip' });
    const ghost: Person = await person(browser, 'ghost', { signedIn: false });
    await ghost.page.goto(`/t/${code}`);
    await expect(ghost.page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    expect(await ghost.page.content()).not.toContain('Private trip');
    await closeAll([host, ghost]);
  });

  test('the hub lists the trip planner', async ({ browser }) => {
    const p = await person(browser, 'visitor');
    await p.page.goto('/share');
    await p.page.getByRole('link', { name: /^Trip planner/ }).click();
    await expect(p.page).toHaveURL(/\/share\/trips$/);
    await p.context.close();
  });
});
