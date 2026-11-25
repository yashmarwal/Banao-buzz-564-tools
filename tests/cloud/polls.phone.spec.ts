import { test, expect } from '@playwright/test';
import { person } from './helpers';

/** Polls on a phone-sized screen: nothing spills sideways and every choice is a comfortable tap. */
test('making a poll, voting and watching results works at phone width', async ({ browser }) => {
  const maker = await person(browser, 'maker', { viewport: { width: 390, height: 780 } });
  const voter = await person(browser, 'voter', { viewport: { width: 390, height: 780 } });
  const noSidewaysScroll = async (page: import('@playwright/test').Page) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth))).toBeLessThanOrEqual(1);

  await maker.page.goto('/share/polls');
  await maker.page.getByRole('button', { name: 'New poll' }).click();
  await noSidewaysScroll(maker.page);
  await maker.page.getByLabel('Your question').fill('Where should we go for the long weekend this year?');
  await maker.page.getByLabel('Option 1', { exact: true }).fill('Goa');
  await maker.page.getByLabel('Option 2', { exact: true }).fill('Manali');
  await maker.page.getByRole('button', { name: 'Create poll' }).click();
  const id = (await maker.page.getByLabel('Link to share').first().inputValue()).split('/v/')[1];
  await noSidewaysScroll(maker.page);

  await voter.page.goto(`/v/${id}`);
  await noSidewaysScroll(voter.page);
  const option = voter.page.locator('label', { hasText: 'Manali' });
  expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await option.tap();
  const vote = voter.page.getByRole('button', { name: 'Vote' });
  expect((await vote.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await vote.tap();
  await expect(voter.page.getByRole('group', { name: 'Results' })).toContainText('1 vote · 100%');
  await noSidewaysScroll(voter.page);
  await maker.context.close(); await voter.context.close();
});
