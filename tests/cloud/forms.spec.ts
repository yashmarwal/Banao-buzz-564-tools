import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { buildForm, person } from './helpers';
import { sql } from './backend';

/**
 * Forms, end to end in a real browser, with different signed-in people in different windows, against the real
 * database rules (see tests/cloud/shim.ts).
 */
test.describe('forms', () => {
  test('signed out, the page asks you to sign in instead of showing anything', async ({ browser }) => {
    const { page, context } = await person(browser, 'ghost', { signedIn: false });
    await page.goto('/share/forms');
    await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'New form' })).toHaveCount(0);
    await context.close();
  });

  test('someone makes a form, another person answers it once, the maker reads the answers', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const guest = await person(browser, 'guest');

    const id = await buildForm(maker.page, 'Event feedback', [{ q: 'Your name?' }, { q: 'What did you think?', kind: 'long' }]);
    await expect(maker.page.getByRole('heading', { name: 'Event feedback' })).toBeVisible();
    await expect(maker.page.getByText('0 answers')).toBeVisible();

    // the guest answers
    await guest.page.goto(`/f/${id}`);
    await expect(guest.page.getByRole('heading', { name: 'Event feedback' })).toBeVisible();
    await guest.page.getByLabel('1. Your name?').fill('Asha');
    await guest.page.getByLabel('2. What did you think?').fill('Loved the music, the food was late.');
    await guest.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(guest.page.getByText('Thank you!')).toBeVisible();

    // answering again is refused, even from a fresh page load
    await guest.page.reload();
    await expect(guest.page.getByText('You have already answered')).toBeVisible();
    await expect(guest.page.getByRole('button', { name: 'Send my answers' })).toHaveCount(0);

    // the maker sees the answers, with no name or account id anywhere on the page
    await maker.page.goto(`/share/forms/${id}`);
    await expect(maker.page.getByRole('cell', { name: 'Asha' })).toBeVisible();
    await expect(maker.page.getByRole('cell', { name: 'Loved the music, the food was late.' })).toBeVisible();
    const html = await maker.page.content();
    expect(html).not.toContain(guest.user.id);
    expect(html).not.toContain(guest.user.email);

    await maker.context.close(); await guest.context.close();
  });

  test('the spreadsheet is made in the browser and defuses answers that would run as a formula', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const guest = await person(browser, 'guest');
    const id = await buildForm(maker.page, 'Sneaky', [{ q: 'Anything?' }]);
    await guest.page.goto(`/f/${id}`);
    await guest.page.getByLabel('1. Anything?').fill('=HYPERLINK("http://evil.example","click")');
    await guest.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(guest.page.getByText('Thank you!')).toBeVisible();

    await maker.page.goto(`/share/forms/${id}`);
    const [download] = await Promise.all([maker.page.waitForEvent('download'), maker.page.getByRole('button', { name: 'Download as spreadsheet' }).click()]);
    expect(download.suggestedFilename()).toBe('sneaky-answers.csv');
    const csv = fs.readFileSync((await download.path())!, 'utf8');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil.example"",""click"")"');
    expect(csv).not.toMatch(/,"=HYPERLINK/);
    await maker.context.close(); await guest.context.close();
  });

  test('counters and limits show before anything is sent, and an empty or too-long answer is stopped with a clear message', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const guest = await person(browser, 'guest');
    const id = await buildForm(maker.page, 'Limits', [{ q: 'Short one' }, { q: 'A paragraph', kind: 'long' }]);

    await guest.page.goto(`/f/${id}`);
    await expect(guest.page.getByText('0/100', { exact: true })).toBeVisible();
    await expect(guest.page.getByText('0/50 words · 0/400')).toBeVisible();
    await guest.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(guest.page.getByRole('alert').filter({ hasText: 'Please answer question 1' })).toBeVisible();

    await guest.page.getByLabel('1. Short one').fill('fine');
    await guest.page.getByLabel('2. A paragraph').fill(Array.from({ length: 51 }, (_, i) => `w${i}`).join(' '));
    await expect(guest.page.getByText(/51\/50 words/)).toBeVisible();
    await guest.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(guest.page.getByRole('alert').filter({ hasText: 'longer than 50 words' })).toBeVisible();
    expect((await sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [id]))[0].n).toBe(0);
    await maker.context.close(); await guest.context.close();
  });

  test('the maker cannot answer their own form; a closed form takes no answers; reopening works', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const guest = await person(browser, 'guest');
    const id = await buildForm(maker.page, 'Open and shut', [{ q: 'Hello?' }]);

    await maker.page.goto(`/f/${id}`);
    await expect(maker.page.getByText('This is your own form')).toBeVisible();
    await expect(maker.page.getByRole('button', { name: 'Send my answers' })).toHaveCount(0);

    await maker.page.goto('/share/forms');
    await maker.page.getByRole('button', { name: 'Close it' }).click();
    await expect(maker.page.getByText('Closed', { exact: true })).toBeVisible();
    await guest.page.goto(`/f/${id}`);
    await expect(guest.page.getByText('This form is closed')).toBeVisible();

    await maker.page.getByRole('button', { name: 'Reopen it' }).click();
    await expect(maker.page.getByText('Open', { exact: true })).toBeVisible();
    await guest.page.reload();
    await expect(guest.page.getByRole('button', { name: 'Send my answers' })).toBeVisible();
    await maker.context.close(); await guest.context.close();
  });

  test('only the maker can open the answers page; everyone else is told it is not theirs', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const other = await person(browser, 'other');
    const id = await buildForm(maker.page, 'Private', [{ q: 'Secret?' }]);
    await other.page.goto(`/share/forms/${id}`);
    await expect(other.page.getByRole('alert').getByText('Not yours')).toBeVisible();
    await maker.context.close(); await other.context.close();
  });

  test('a form that does not exist says so plainly', async ({ browser }) => {
    const p = await person(browser, 'lost');
    await p.page.goto('/f/zzzzzzzz');
    await expect(p.page.getByRole('alert').getByText('Not found')).toBeVisible();
    await p.context.close();
  });

  test('deleting asks first, then removes the form and its answers; the link stops working', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    const guest = await person(browser, 'guest');
    const id = await buildForm(maker.page, 'Temporary', [{ q: 'Hi?' }]);
    await guest.page.goto(`/f/${id}`);
    await guest.page.getByLabel('1. Hi?').fill('hello');
    await guest.page.getByRole('button', { name: 'Send my answers' }).click();
    await expect(guest.page.getByText('Thank you!')).toBeVisible();

    await maker.page.goto('/share/forms');
    await maker.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(maker.page.getByRole('alertdialog')).toContainText('1 answer');
    await maker.page.getByRole('button', { name: 'Keep it' }).click();
    await expect(maker.page.getByRole('heading', { name: 'Temporary' })).toBeVisible();

    await maker.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await maker.page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(maker.page.getByRole('heading', { name: 'Temporary' })).toHaveCount(0);
    expect((await sql('select count(*)::int as n from cloud_form_answers where form_id = $1', [id]))[0].n).toBe(0);
    await guest.page.reload();
    await expect(guest.page.getByRole('alert').getByText('Not found')).toBeVisible();
    await maker.context.close(); await guest.context.close();
  });

  test('the builder stops at 10 questions and at 3 forms, and says how many are used', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    await maker.page.goto('/share/forms');
    await maker.page.getByRole('button', { name: 'New form' }).click();
    for (let i = 0; i < 9; i++) await maker.page.getByRole('button', { name: 'Add a question' }).click();
    await expect(maker.page.getByText('10 of 10 questions')).toBeVisible();
    await expect(maker.page.getByRole('button', { name: 'Add a question' })).toBeDisabled();
    await maker.page.getByRole('button', { name: cancelName() }).click();

    for (const title of ['One', 'Two', 'Three']) await buildForm(maker.page, title, [{ q: `${title}?` }]);
    await maker.page.goto('/share/forms');
    await expect(maker.page.getByText('3 of 3 forms')).toBeVisible();
    await expect(maker.page.getByRole('button', { name: 'New form' })).toBeDisabled();
    await maker.context.close();
  });

  test('an empty form is stopped with a message that says what to fix', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    await maker.page.goto('/share/forms');
    await maker.page.getByRole('button', { name: 'New form' }).click();
    await maker.page.getByRole('button', { name: 'Create form' }).click();
    await expect(maker.page.getByRole('alert').filter({ hasText: 'Give the form a title' })).toBeVisible();
    await maker.page.getByLabel('Form title').fill('Has a title');
    await maker.page.getByRole('button', { name: 'Create form' }).click();
    await expect(maker.page.getByRole('alert').filter({ hasText: 'Question 1 is empty' })).toBeVisible();
    await maker.context.close();
  });

  test('questions can be reordered and removed', async ({ browser }) => {
    const maker = await person(browser, 'maker');
    await maker.page.goto('/share/forms');
    await maker.page.getByRole('button', { name: 'New form' }).click();
    await maker.page.getByRole('button', { name: 'Add a question' }).click();
    const items = maker.page.locator('ol[aria-label="Questions"] > li');
    await items.nth(0).getByLabel('Question', { exact: true }).fill('first');
    await items.nth(1).getByLabel('Question', { exact: true }).fill('second');
    await maker.page.getByRole('button', { name: 'Move question 2 up' }).click();
    await expect(items.nth(0).getByLabel('Question', { exact: true })).toHaveValue('second');
    await maker.page.getByRole('button', { name: 'Remove question 1' }).click();
    await expect(items).toHaveCount(1);
    await expect(maker.page.getByRole('button', { name: 'Remove question 1' })).toBeDisabled(); // the last one stays
    await maker.context.close();
  });
});

function cancelName() { return 'Cancel'; }
