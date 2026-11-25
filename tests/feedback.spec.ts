import { test, expect, type Page } from '@playwright/test';

/**
 * The feedback form above the footer, and the review pop-up that asks once a day after a task. The main config marks
 * "already asked today" for every other test so the pop-up never gets in their way; these tests start fresh.
 */
test.use({ storageState: { cookies: [], origins: [] } });

const TOOL = '/tool/mortgage-amortization-calculator';
const runTool = async (page: Page) => page.getByRole('button', { name: /^(Calculate|Run Tool)$/ }).first().click();
const popup = (page: Page) => page.getByRole('dialog', { name: 'How was that?' });
const asMail = (href: string) => {
  const u = new URL(href);
  return { to: decodeURIComponent(u.pathname), subject: u.searchParams.get('subject') ?? '', body: u.searchParams.get('body') ?? '' };
};
const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('banao_review_v1') || '{}'));

test.describe('feedback form above the footer', () => {
  test('is on the home page, a tool page and a legal page, above the footer', async ({ page }) => {
    for (const url of ['/', TOOL, '/legal/terms']) {
      await page.goto(url);
      const strip = page.getByRole('region', { name: /Request a feature, leave a review or suggest an improvement/ });
      await expect(strip).toBeVisible();
      const [s, f] = await Promise.all([strip.boundingBox(), page.getByRole('contentinfo').boundingBox()]);
      expect(s!.y + s!.height).toBeLessThanOrEqual(f!.y + 1);
    }
  });

  test('opens an email to connect@phaseline.in with the chosen type, the page and the message filled in', async ({ page }) => {
    await page.goto(TOOL);
    const strip = page.getByRole('region', { name: /Request a feature/ });
    await strip.getByRole('button', { name: 'Suggest an improvement' }).click();
    await expect(strip.getByRole('button', { name: 'Suggest an improvement' })).toHaveAttribute('aria-pressed', 'true');
    await strip.getByLabel('Your message').fill('The table is hard to read & too small #1');
    const link = strip.getByRole('link', { name: 'Open in my email app' });
    const m = asMail((await link.getAttribute('href'))!);
    expect(m.to).toBe('connect@phaseline.in');
    expect(m.subject).toBe('Banao Buzz: Improvement');
    expect(m.body).toContain('Type: Suggest an improvement');
    expect(m.body).toContain(`Page I was on: ${TOOL}`);
    expect(m.body).toContain('The table is hard to read & too small #1');
  });

  test('with nothing typed the email still has a prompt, and the counter stops at 1000', async ({ page }) => {
    await page.goto('/');
    const strip = page.getByRole('region', { name: /Request a feature/ });
    const m = asMail((await strip.getByRole('link', { name: 'Open in my email app' }).getAttribute('href'))!);
    expect(m.subject).toBe('Banao Buzz: Feature request');
    expect(m.body).toContain('what you would like to be able to do');
    await strip.getByLabel('Your message').fill('x'.repeat(1500));
    await expect(strip.getByText('1000/1000')).toBeVisible();
  });

  test('"Copy the message" gives the same text, for people with no email app', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    const strip = page.getByRole('region', { name: /Request a feature/ });
    await strip.getByLabel('Your message').fill('Please add a dark chart theme');
    await strip.getByRole('button', { name: 'Copy the message' }).click();
    await expect(strip.getByRole('button', { name: 'Copied' })).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain('To: connect@phaseline.in');
    expect(text).toContain('Please add a dark chart theme');
  });
});

test.describe('review pop-up', () => {
  test('does not appear just for visiting, only after a task is done', async ({ page }) => {
    await page.goto(TOOL);
    await page.waitForTimeout(3500);
    await expect(popup(page)).toHaveCount(0);
    await runTool(page);
    await expect(popup(page)).toBeVisible({ timeout: 8000 });
  });

  test('stars lead to an email with the rating and the tool; sending marks the review as done', async ({ page }) => {
    await page.goto(TOOL);
    await runTool(page);
    const dialog = popup(page);
    await expect(dialog).toBeVisible({ timeout: 8000 });
    await expect(dialog.getByLabel('Anything to add?')).toHaveCount(0); // nothing to send before a star is chosen
    await dialog.getByRole('button', { name: '4 stars' }).click();
    await expect(dialog.getByRole('button', { name: '4 stars' })).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByLabel('Anything to add?').fill('Quick and clear');
    const link = dialog.getByRole('link', { name: 'Send my review' });
    const m = asMail((await link.getAttribute('href'))!);
    expect(m.to).toBe('connect@phaseline.in');
    expect(m.subject).toBe('Banao Buzz review: 4 out of 5 stars');
    expect(m.body).toContain('★★★★☆');
    expect(m.body).toContain('Quick and clear');
    expect(m.body).toMatch(/Tool I just used: .*[Mm]ortgage/);
    await link.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault())); // do not leave the page for the mail app
    await link.click();
    await expect(dialog).toHaveCount(0);
    expect((await state(page)).reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('once a day: not after the next task, not after a reload, but again on another day', async ({ page }) => {
    await page.goto(TOOL);
    await runTool(page);
    await expect(popup(page)).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Not now' }).click();
    await expect(popup(page)).toHaveCount(0);

    await runTool(page); // another task, same day
    await page.waitForTimeout(3800);
    await expect(popup(page)).toHaveCount(0);

    await page.reload(); // a new visit, same day
    await runTool(page);
    await page.waitForTimeout(3800);
    await expect(popup(page)).toHaveCount(0);

    // pretend it was asked yesterday
    await page.evaluate(() => {
      const d = new Date(Date.now() - 86_400_000);
      const p = (n: number) => String(n).padStart(2, '0');
      localStorage.setItem('banao_review_v1', JSON.stringify({ lastAsked: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }));
    });
    await page.reload();
    await runTool(page);
    await expect(popup(page)).toBeVisible({ timeout: 8000 });
  });

  test('Escape closes it, and it counts as asked for today', async ({ page }) => {
    await page.goto(TOOL);
    await runTool(page);
    await expect(popup(page)).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await page.reload();
    await runTool(page);
    await page.waitForTimeout(3800);
    await expect(popup(page)).toHaveCount(0);
  });

  test('after a review was sent it stays away for a month', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const d = new Date(Date.now() - 5 * 86_400_000);
      const p = (n: number) => String(n).padStart(2, '0');
      const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      localStorage.setItem('banao_review_v1', JSON.stringify({ lastAsked: day, reviewedOn: day }));
    });
    await page.goto(TOOL);
    await runTool(page);
    await page.waitForTimeout(3800);
    await expect(popup(page)).toHaveCount(0);
  });

  test('a failed run (missing input) does not count as a finished task', async ({ page }) => {
    await page.goto('/tool/image-compressor'); // needs a file: running with none is refused
    await page.getByRole('button', { name: /^(Run Tool|Compress|Reduce)/ }).first().click();
    await page.waitForTimeout(3800);
    await expect(popup(page)).toHaveCount(0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });

  test('the pop-up fits the screen, its stars are thumb-sized, and the form has no sideways scroll', async ({ page }) => {
    await page.goto(TOOL);
    await runTool(page);
    const dialog = popup(page);
    await expect(dialog).toBeVisible({ timeout: 8000 });
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(780);
    for (const n of [1, 5]) expect((await dialog.getByRole('button', { name: new RegExp(`^${n} stars?$`) }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await dialog.getByRole('button', { name: '5 stars' }).tap();
    await expect(dialog.getByRole('link', { name: 'Send my review' })).toBeVisible();
    const after = (await dialog.boundingBox())!;
    expect(after.y).toBeGreaterThanOrEqual(0); // still fully on screen once the comment box has opened
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);
  });

  test('the feedback form fits a phone and its buttons are thumb-sized', async ({ page }) => {
    await page.goto('/');
    const strip = page.getByRole('region', { name: /Request a feature/ });
    await strip.scrollIntoViewIfNeeded();
    for (const name of ['Request a feature', 'Leave a review', 'Suggest an improvement']) {
      expect((await strip.getByRole('button', { name }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect((await strip.getByRole('link', { name: 'Open in my email app' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);
  });
});
