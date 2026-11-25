import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { installShim, newUser, signInAs, type TestUser } from './shim';

export interface Person { user: TestUser; context: BrowserContext; page: Page }

/** A browser window signed in as a brand new person (or signed out, when asked). */
export async function person(browser: Browser, label: string, options: { signedIn?: boolean; viewport?: { width: number; height: number } } = {}): Promise<Person> {
  const user = await newUser(label);
  const context = await browser.newContext(options.viewport ? { viewport: options.viewport } : {});
  await installShim(context);
  if (options.signedIn !== false) await signInAs(context, user);
  const page = await context.newPage();
  return { user, context, page };
}

/** Fill in the form builder and press Create. Returns the link code. */
export async function buildForm(page: Page, title: string, questions: { q: string; kind?: 'short' | 'long' }[]): Promise<string> {
  await page.goto('/share/forms');
  await page.getByRole('button', { name: 'New form' }).click();
  await page.getByLabel('Form title').fill(title);
  for (let i = 0; i < questions.length; i++) {
    if (i > 0) await page.getByRole('button', { name: 'Add a question' }).click();
    const box = page.locator('ol[aria-label="Questions"] > li').nth(i);
    await box.getByLabel('Question', { exact: true }).fill(questions[i].q);
    if (questions[i].kind) await box.getByLabel('Answer type').selectOption(questions[i].kind!);
  }
  await page.getByRole('button', { name: 'Create form' }).click();
  const link = page.getByLabel('Link to share').first();
  await expect(link).toBeVisible();
  const url = await link.inputValue();
  return url.split('/f/')[1];
}
