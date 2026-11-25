import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';

/**
 * The real sign-up and sign-in screens, not injected sessions: a person arrives signed out, creates an account, uses a
 * feature, signs out, and signs back in. Runs against the local backend (see playwright.cloud.config.ts).
 */
test.describe('signing up and in for the online features', () => {
  test('a new person creates an account, makes a form, signs out, and signs back in to find it', async ({ page }) => {
    const email = `walkthrough-${randomBytes(3).toString('hex')}@example.test`;
    const password = 'a-good-password-1';

    await page.goto('/share/forms');
    await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign in or create an account' }).click();

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Create account', exact: true }).click(); // switch to sign-up
    await expect(dialog.getByRole('heading', { name: 'Create your free account' })).toBeVisible();
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password').fill(password);
    await dialog.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByRole('button', { name: 'New form' })).toBeVisible(); // signed in, the page opened up
    await page.getByRole('button', { name: 'New form' }).click();
    await page.getByLabel('Form title').fill('Made after signing up');
    await page.getByLabel('Question', { exact: true }).fill('Works?');
    await page.getByRole('button', { name: 'Create form' }).click();
    await expect(page.getByRole('heading', { name: 'Made after signing up' })).toBeVisible();

    // sign out
    await page.getByRole('button', { name: /sign out|log out/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();

    // sign back in and find it again
    await page.getByRole('button', { name: 'Sign in or create an account' }).click();
    await page.getByRole('dialog').getByLabel('Email address').fill(email);
    await page.getByRole('dialog').getByLabel('Password').fill(password);
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Made after signing up' })).toBeVisible();
  });

  test('a wrong password is refused with a clear message, and nothing opens up', async ({ page }) => {
    await page.goto('/share/forms');
    await page.getByRole('button', { name: 'Sign in or create an account' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Email address').fill('nobody@example.test');
    await dialog.getByLabel('Password').fill('not-the-password');
    await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(dialog.getByText(/invalid login credentials|incorrect|wrong/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'New form' })).toHaveCount(0);
  });
});

test('the sign-in dialog starts on "Sign in" every time it opens, even after a visit to "Create account"', async ({ page }) => {
  await page.goto('/share/forms');
  await page.getByRole('button', { name: 'Sign in or create an account' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Create your free account' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign in or create an account' }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Sign in to run tools' })).toBeVisible();
});
