import { test, expect } from '@playwright/test';
import { buildForm, person } from './helpers';

/** Forms on a phone-sized screen: nothing spills sideways and every control is a comfortable tap. */
test.describe('forms on a phone', () => {
  const noSidewaysScroll = async (page: import('@playwright/test').Page) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

  test('making, sharing and answering a form works at phone width', async ({ browser }) => {
    const maker = await person(browser, 'maker', { viewport: { width: 390, height: 780 } });
    const guest = await person(browser, 'guest', { viewport: { width: 390, height: 780 } });

    await maker.page.goto('/share/forms');
    await noSidewaysScroll(maker.page);
    const id = await buildForm(maker.page, 'Phone form', [{ q: 'Your name?' }, { q: 'Tell us more', kind: 'long' }]);
    await noSidewaysScroll(maker.page);

    for (const name of ['See answers', 'Close it']) {
      const box = (await maker.page.getByRole(name === 'See answers' ? 'link' : 'button', { name }).boundingBox())!;
      expect(box.height, name).toBeGreaterThanOrEqual(44);
    }

    await guest.page.goto(`/f/${id}`);
    await noSidewaysScroll(guest.page);
    await guest.page.getByLabel('1. Your name?').fill('Ravi');
    await guest.page.getByLabel('2. Tell us more').fill('All good');
    const send = guest.page.getByRole('button', { name: 'Send my answers' });
    expect((await send.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await send.click();
    await expect(guest.page.getByText('Thank you!')).toBeVisible();

    await maker.page.goto(`/share/forms/${id}`);
    await expect(maker.page.getByRole('cell', { name: 'Ravi' })).toBeVisible();
    await noSidewaysScroll(maker.page); // the answers table scrolls inside its own box, not the page
    await maker.context.close(); await guest.context.close();
  });
});
