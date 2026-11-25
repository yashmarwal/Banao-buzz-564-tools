import { expect, type Browser, type Page } from '@playwright/test';
import { person, type Person } from './helpers';

/** Host a game from the lobby and return the room code (the host is left on the waiting screen). */
export async function hostGame(page: Page, title: string, name: string, players?: number): Promise<string> {
  await page.goto('/share/games');
  await page.getByRole('radio', { name: new RegExp(`^${title}`) }).check();
  if (players) await page.getByLabel('How many players?').selectOption(String(players));
  await page.getByLabel('Your name in the game').fill(name);
  await page.getByRole('button', { name: 'Start a room' }).click();
  await expect(page).toHaveURL(/\/g\/[a-z2-9]{6}$/);
  return page.url().split('/g/')[1];
}

/** Open an invite link and join with a name. */
export async function joinGame(page: Page, code: string, name: string) {
  await page.goto(`/g/${code}`);
  await page.getByLabel('Your name in this game').fill(name);
  await page.getByRole('button', { name: 'Join the game' }).click();
  await expect(page.getByRole('list', { name: 'Players' })).toContainText(name);
}

/** Everyone in a room, started: returns the people in seat order. */
export async function startedRoom(browser: Browser, title: string, count = 2, viewport?: { width: number; height: number }): Promise<{ code: string; people: Person[] }> {
  const people: Person[] = [];
  for (let i = 0; i < count; i++) people.push(await person(browser, i === 0 ? 'host' : `guest${i}`, viewport ? { viewport } : {}));
  const code = await hostGame(people[0].page, title, 'Host', count > 2 ? count : undefined);
  for (let i = 1; i < count; i++) await joinGame(people[i].page, code, `Guest ${i}`);
  await expect(people[0].page.getByRole('button', { name: 'Start the game' })).toBeEnabled();
  await people[0].page.getByRole('button', { name: 'Start the game' }).click();
  return { code, people };
}

export const closeAll = async (people: Person[]) => { for (const p of people) await p.context.close(); };
