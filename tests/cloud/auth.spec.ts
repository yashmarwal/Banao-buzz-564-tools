import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';

/**
 * Sign-in is by Google only. Google cannot be reached from a backend running on this computer, so these tests use the
 * clearly labelled "this computer only" test sign-in that the dialog shows ONLY for a local backend. What they prove:
 * the dialog offers Google and says what Google shares, it never shows a password or a "create account" step, the
 * sign-in flow opens the features up, and signing out and back in finds the same account.
 */
test.describe('signing in for the online features', () => {
  test('the sign-in dialog offers Google, says what we receive, and has no password or create-account step', async ({ page }) => {
    await page.goto('/share/forms');
    await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Sign in to run tools' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(dialog).toContainText('name, email address and profile picture');
    await expect(dialog).toContainText('We never see your Google password');
    await expect(dialog.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/legal/terms');
    await expect(dialog.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/legal/privacy');
    // nothing about passwords or making a separate account
    await expect(dialog.locator('input[type="password"]')).toHaveCount(0);
    await expect(dialog.getByText(/create (your free )?account|forgot password|new here|choose a password/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/^password$/i)).toHaveCount(0);
  });

  test('on a local backend a test sign-in by email works; the account is found again after signing out and in', async ({ page }) => {
    const email = `walkthrough-${randomBytes(3).toString('hex')}@example.test`;
    await page.goto('/share/forms');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('This computer only: test sign-in')).toBeVisible();
    await dialog.getByLabel('Test email address').fill(email);
    await dialog.getByRole('button', { name: 'Sign in for testing' }).click();

    await expect(page.getByRole('button', { name: 'New form' })).toBeVisible(); // signed in, the page opened up
    await page.getByRole('button', { name: 'New form' }).click();
    await page.getByLabel('Form title').fill('Made after signing in');
    await page.getByLabel('Question', { exact: true }).fill('Works?');
    await page.getByRole('button', { name: 'Create form' }).click();
    await expect(page.getByRole('heading', { name: 'Made after signing in' })).toBeVisible();

    await page.getByRole('banner').getByRole('button', { name: /^Your account menu/ }).click(); // the avatar opens the menu
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('dialog').getByLabel('Test email address').fill(email);
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in for testing' }).click();
    await expect(page.getByRole('heading', { name: 'Made after signing in' })).toBeVisible();
  });

  test('the dialog closes with Escape, and opens clean again', async ({ page }) => {
    await page.goto('/share/forms');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('dialog').getByLabel('Test email address').fill('typed@example.test');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Sign in to run tools' })).toBeVisible();
    await expect(page.getByRole('dialog').getByLabel('Test email address')).toHaveValue('');
  });

  test('Continue with Google sends the person to the Google sign-in, asking for nothing but the sign-in', async ({ page }) => {
    await page.goto('/share/forms');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    // supabase-js leaves the page for <project>/auth/v1/authorize?provider=google; catch that request instead of leaving
    const leaving = page.waitForRequest((r) => /\/auth\/v1\/authorize\?/.test(r.url()));
    await page.route(/\/auth\/v1\/authorize\?/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Google would open here</p>' }));
    await page.getByRole('dialog').getByRole('button', { name: 'Continue with Google' }).click();
    const url = new URL((await leaving).url());
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_to')).toMatch(/\/share\/forms$/); // and brings the person back to where they were
    expect(url.searchParams.get('scopes') ?? '').not.toMatch(/drive|gmail|calendar|contacts|youtube/i);
  });
});
