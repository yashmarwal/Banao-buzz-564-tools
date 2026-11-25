import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';
import { sql } from './backend';

/** Polls, end to end, with different signed-in people in different windows, against the real database rules. */
async function buildPoll(page: Page, question: string, options: string[]): Promise<string> {
  await page.goto('/share/polls');
  await page.getByRole('button', { name: 'New poll' }).click();
  await page.getByLabel('Your question').fill(question);
  for (let i = 0; i < options.length; i++) {
    if (i >= 2) await page.getByRole('button', { name: 'Add an option' }).click();
    await page.getByLabel(`Option ${i + 1}`, { exact: true }).fill(options[i]);
  }
  await page.getByRole('button', { name: 'Create poll' }).click();
  const link = page.getByLabel('Link to share').first();
  await expect(link).toBeVisible();
  return (await link.inputValue()).split('/v/')[1];
}

test.describe('polls', () => {
  test('someone makes a poll, another person votes and sees the results, and can change their vote', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const voter = await person(browser, 'voter');
    const id = await buildPoll(maker.page, 'Pizza or pasta?', ['Pizza', 'Pasta']);

    await voter.page.goto(`/v/${id}`);
    await expect(voter.page.getByRole('heading', { name: 'Pizza or pasta?' })).toBeVisible();
    await expect(voter.page.getByText('% ')).toHaveCount(0); // no results before voting
    await expect(voter.page.getByRole('button', { name: 'Vote' })).toBeDisabled(); // nothing chosen yet
    await voter.page.getByLabel('Pasta').check();
    await voter.page.getByRole('button', { name: 'Vote' }).click();
    const results = voter.page.getByRole('group', { name: 'Results' });
    await expect(results).toContainText('Pasta');
    await expect(results).toContainText('1 vote · 100%');
    await expect(results.getByText('Your vote')).toBeVisible();

    await voter.page.reload();
    await expect(voter.page.getByRole('group', { name: 'Results' })).toContainText('1 vote so far');

    await voter.page.getByRole('button', { name: 'Change my vote' }).click();
    await voter.page.getByLabel('Pizza').check();
    await voter.page.getByRole('button', { name: 'Change my vote' }).click();
    await expect(voter.page.getByRole('group', { name: 'Results' })).toContainText('1 vote so far'); // changed, not added
    await expect(voter.page.getByRole('listitem').filter({ hasText: 'Pizza' }).getByText('Your vote')).toBeVisible();
    expect((await sql('select count(*)::int as n from cloud_poll_votes where poll_id = $1', [id]))[0].n).toBe(1);
    await maker.context.close(); await voter.context.close();
  });

  test('the maker sees results straight away and the count on their list', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const a = await person(browser, 'a');
    const b = await person(browser, 'b');
    const id = await buildPoll(maker.page, 'Which day?', ['Friday', 'Saturday', 'Sunday']);
    for (const [who, option] of [[a, 'Friday'], [b, 'Friday']] as const) {
      await who.page.goto(`/v/${id}`);
      await who.page.getByLabel(option).check();
      await who.page.getByRole('button', { name: 'Vote' }).click();
      await expect(who.page.getByRole('group', { name: 'Results' })).toBeVisible();
    }
    await maker.page.goto(`/v/${id}`);
    await expect(maker.page.getByRole('group', { name: 'Results' })).toContainText('2 votes · 100%');
    await maker.page.goto('/share/polls');
    await expect(maker.page.getByText('2 votes', { exact: true })).toBeVisible();
    // nothing on any of these pages says who voted
    const html = await maker.page.content();
    expect(html).not.toContain(a.user.id);
    expect(html).not.toContain(b.user.email);
    await maker.context.close(); await a.context.close(); await b.context.close();
  });

  test('results move by themselves while someone is watching', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const watcher = await person(browser, 'watcher');
    const late = await person(browser, 'late');
    const id = await buildPoll(maker.page, 'Live?', ['Yes', 'No']);
    await watcher.page.goto(`/v/${id}`);
    await watcher.page.getByLabel('Yes').check();
    await watcher.page.getByRole('button', { name: 'Vote' }).click();
    await expect(watcher.page.getByRole('group', { name: 'Results' })).toContainText('1 vote so far');

    await late.page.goto(`/v/${id}`);
    await late.page.getByLabel('No').check();
    await late.page.getByRole('button', { name: 'Vote' }).click();
    await expect(watcher.page.getByRole('group', { name: 'Results' })).toContainText('2 votes so far', { timeout: 15000 });
    await maker.context.close(); await watcher.context.close(); await late.context.close();
  });

  test('a closed poll shows final results and takes no votes; reopening lets people vote again', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const voter = await person(browser, 'voter');
    const late = await person(browser, 'late');
    const id = await buildPoll(maker.page, 'Closing?', ['Yes', 'No']);
    await voter.page.goto(`/v/${id}`);
    await voter.page.getByLabel('Yes').check();
    await voter.page.getByRole('button', { name: 'Vote' }).click();
    await expect(voter.page.getByRole('group', { name: 'Results' })).toBeVisible();

    await maker.page.goto('/share/polls');
    await maker.page.getByRole('button', { name: 'Close it' }).click();
    await expect(maker.page.getByText('Closed', { exact: true })).toBeVisible();

    await late.page.goto(`/v/${id}`);
    await expect(late.page.getByText('This poll is closed. These are the final results.')).toBeVisible();
    await expect(late.page.getByRole('group', { name: 'Results' })).toContainText('1 vote so far'); // everyone sees them once it is closed
    await expect(late.page.getByRole('button', { name: 'Vote' })).toHaveCount(0);

    await maker.page.getByRole('button', { name: 'Reopen it' }).click();
    await late.page.reload();
    await expect(late.page.getByRole('button', { name: 'Vote' })).toBeVisible();
    await maker.context.close(); await voter.context.close(); await late.context.close();
  });

  test('the builder stops at 6 options, keeps at least 2, and says what to fix', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    await maker.page.goto('/share/polls');
    await maker.page.getByRole('button', { name: 'New poll' }).click();
    await expect(maker.page.getByRole('button', { name: 'Remove option 1' })).toBeDisabled(); // two is the least
    for (let i = 0; i < 4; i++) await maker.page.getByRole('button', { name: 'Add an option' }).click();
    await expect(maker.page.getByText('6 of 6 options')).toBeVisible();
    await expect(maker.page.getByRole('button', { name: 'Add an option' })).toBeDisabled();
    await maker.page.getByRole('button', { name: 'Remove option 6' }).click();
    await expect(maker.page.getByText('5 of 6 options')).toBeVisible();

    await maker.page.getByRole('button', { name: 'Create poll' }).click();
    await expect(maker.page.getByRole('alert').filter({ hasText: 'Write the poll question' })).toBeVisible();
    await maker.page.getByLabel('Your question').fill('Dupes?');
    for (let i = 1; i <= 5; i++) await maker.page.getByLabel(`Option ${i}`, { exact: true }).fill(i <= 2 ? 'same' : `x${i}`);
    await maker.page.getByRole('button', { name: 'Create poll' }).click();
    await expect(maker.page.getByRole('alert').filter({ hasText: 'the same as another option' })).toBeVisible();
    await maker.context.close();
  });

  test('deleting asks first, then removes the poll and its votes; the link stops working', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const voter = await person(browser, 'voter');
    const id = await buildPoll(maker.page, 'Temporary?', ['Yes', 'No']);
    await voter.page.goto(`/v/${id}`);
    await voter.page.getByLabel('Yes').check();
    await voter.page.getByRole('button', { name: 'Vote' }).click();
    await expect(voter.page.getByRole('group', { name: 'Results' })).toBeVisible();

    await maker.page.goto('/share/polls');
    await maker.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(maker.page.getByRole('alertdialog')).toContainText('1 vote');
    await maker.page.getByRole('button', { name: 'Keep it' }).click();
    await maker.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await maker.page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(maker.page.getByRole('heading', { name: 'Temporary?' })).toHaveCount(0);
    expect((await sql('select count(*)::int as n from cloud_poll_votes where poll_id = $1', [id]))[0].n).toBe(0);
    await voter.page.reload();
    await expect(voter.page.getByRole('alert').getByText('Not found')).toBeVisible();
    await maker.context.close(); await voter.context.close();
  });

  test('a poll that does not exist, and signing out, are handled plainly', async ({ browser }) => {
    const p = await person(browser, 'lost');
    await p.page.goto('/v/zzzzzzzz');
    await expect(p.page.getByRole('alert').getByText('Not found')).toBeVisible();
    const ghost = await person(browser, 'ghost', { signedIn: false });
    await ghost.page.goto('/v/zzzzzzzz');
    await expect(ghost.page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    await p.context.close(); await ghost.context.close();
  });
});
