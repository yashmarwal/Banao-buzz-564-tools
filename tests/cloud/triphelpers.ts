import { expect, type Page } from '@playwright/test';

/** Fill in "Plan a trip" and create it. Returns the trip's code (the last part of its link). */
export async function makeTrip(page: Page, o: { title?: string; destination?: string; start?: string; days?: number; currency?: string; name?: string } = {}): Promise<string> {
  await page.goto('/share/trips');
  await page.getByRole('button', { name: 'Plan a trip' }).click();
  await page.getByLabel('Trip title').fill(o.title ?? 'Goa with the gang');
  await page.getByLabel('Where to?').fill(o.destination ?? 'Goa');
  await page.getByLabel('First day').fill(o.start ?? '2027-03-30');
  await page.getByLabel('How many days?').selectOption(String(o.days ?? 3));
  await page.getByLabel('Money in').fill(o.currency ?? '₹');
  await page.getByLabel('Your name on this trip').fill(o.name ?? 'Host');
  await page.getByRole('button', { name: 'Create the trip' }).click();
  await expect(page).toHaveURL(/\/t\/[a-z2-9]{8}$/);
  return page.url().split('/t/')[1];
}

/** Open an invite link, pick a name and join. */
export async function joinTrip(page: Page, code: string, name: string) {
  await page.goto(`/t/${code}`);
  await page.getByLabel('Your name on this trip').fill(name);
  await page.getByRole('button', { name: 'Join the trip' }).click();
  await expect(page.getByRole('tablist', { name: 'Trip sections' })).toBeVisible();
}

export const tab = (page: Page, name: string) => page.getByRole('tab', { name });
export const day = (page: Page, n: number) => page.getByRole('group', { name: new RegExp(`^Day ${n}\\b`) });

/** Messages the screen shows about a problem (not the page-change announcer Next adds to every page). */
export const problem = (page: Page) => page.getByRole('main').getByRole('alert');
