import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { person } from './helpers';

/** The landing page on a phone: the owner can build it, and a visitor can read it and tap the contact buttons. */
test('building a page and using its contact form works at phone width', async ({ browser }) => {
  const owner = await person(browser, 'owner', { viewport: { width: 390, height: 780 } });
  const visitor = await person(browser, 'visitor', { signedIn: false, viewport: { width: 390, height: 780 } });
  const noSidewaysScroll = async (page: import('@playwright/test').Page) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

  const slug = `phone-${randomBytes(3).toString('hex')}`;
  await owner.page.goto('/share/landing');
  await noSidewaysScroll(owner.page);
  await owner.page.getByLabel('Web address').fill(slug);
  await owner.page.getByLabel('Business name').fill('Phone Bakery with a rather long name');
  await owner.page.getByLabel('Email address').fill('hello@phone.example');
  await owner.page.getByLabel('WhatsApp number').fill('919876543210');
  await owner.page.getByRole('button', { name: 'Create my page' }).tap();
  await expect(owner.page.getByRole('heading', { name: 'Your page is live' })).toBeVisible();
  await noSidewaysScroll(owner.page);

  await visitor.page.goto(`/s/${slug}`);
  await noSidewaysScroll(visitor.page);
  await visitor.page.getByLabel('Your name').fill('Ravi');
  await visitor.page.getByLabel('Your message').fill('Hello from a phone');
  for (const name of ['Send on WhatsApp', 'Send by email']) {
    const box = (await visitor.page.getByRole('link', { name }).boundingBox())!;
    expect(box.height, name).toBeGreaterThanOrEqual(44);
    expect(box.width, name).toBeGreaterThan(150);
  }
  await noSidewaysScroll(visitor.page);
  await owner.context.close(); await visitor.context.close();
});
