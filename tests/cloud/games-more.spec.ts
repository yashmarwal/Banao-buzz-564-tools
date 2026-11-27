import { test, expect, type Page } from '@playwright/test';
import { sql } from './backend';
import { closeAll, startedRoom } from './gamehelpers';
import { GameSession } from '../../apps/web/lib/cloud/games/session';
import { snakes } from '../../apps/web/lib/cloud/games/snakes';

/** Snakes & ladders, ludo and chess, end to end with real players in separate windows. */

/** Put dice rolls straight into a room's log (as the database would have rolled them), so a long game can be set up fast. */
async function insertRolls(code: string, rolls: { seat: number; v: number }[]) {
  const last = (await sql('select max(seq)::int as n from cloud_room_moves where room_id = $1', [code]))[0].n;
  const params: unknown[] = [code];
  const values = rolls.map((r, i) => {
    params.push(last + 1 + i, r.seat, JSON.stringify({ v: r.v }));
    return `($1, $${params.length - 2}, $${params.length - 1}, 'roll', $${params.length}::jsonb)`;
  });
  await sql(`insert into cloud_room_moves (room_id, seq, seat, kind, payload) values ${values.join(', ')}`, params);
}
const lastRoll = async (code: string) => (await sql("select seat, payload->>'v' as v from cloud_room_moves where room_id = $1 and kind = 'roll' order by seq desc limit 1", [code]))[0];

test.describe('snakes & ladders', () => {
  test('three players: only the one whose turn it is can roll, the server rolls, and everyone sees the same die and positions', async ({ browser }) => {
    const { code, people: [host, g1, g2] } = await startedRoom(browser, 'Snakes & Ladders', 3);
    await expect(g2.page.getByRole('group', { name: 'Snakes and ladders board' })).toBeVisible({ timeout: 8000 });
    await expect(g1.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();
    await expect(g2.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled();

    await host.page.getByRole('button', { name: 'Roll the dice' }).click();
    const { v, seat } = await lastRoll(code);
    expect(seat).toBe(0);
    for (const p of [host, g1, g2]) await expect(p.page.getByRole('img', { name: `Die: ${v}` })).toBeVisible({ timeout: 8000 });
    await expect(g1.page.getByText(/Host rolled/)).toBeVisible({ timeout: 8000 });
    await expect(g1.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled(); // now it is guest 1's turn
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();
    await expect(g2.page.getByRole('list', { name: 'Where everyone is' })).toContainText(/Host: (square \d+|not on the board yet)/);
    await closeAll([host, g1, g2]);
  });

  test('a whole game ends with a winner on every screen (rolls set up in the database to save time)', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Snakes & Ladders');
    await expect(guest.page.getByRole('group', { name: 'Snakes and ladders board' })).toBeVisible({ timeout: 8000 });
    // work out a real game with the same rules: the host rolls whatever gets closest to 100, the guest always rolls a 1
    // the board is picked from the game's seed, so the simulation starts from the same seed the room stored
    const seed = Number((await sql("select payload->>'seed' as s from cloud_room_moves where room_id = $1 and kind = 'start' order by seq desc limit 1", [code]))[0].s);
    const sim = new GameSession(snakes, 2);
    sim.ingest([{ seq: 0, seat: null, kind: 'start', payload: { seed } }]);
    const rolls: { seat: number; v: number }[] = [];
    while (snakes.turn(sim.state) !== null && rolls.length < 400) {
      const seat = snakes.turn(sim.state)!;
      let v = 1;
      if (seat === 0) {
        let best = -1;
        for (let t = 1; t <= 6; t++) {
          const probe = new GameSession(snakes, 2);
          probe.state = sim.state; probe.lastSeq = sim.lastSeq;
          probe.ingest([{ seq: probe.lastSeq + 1, seat, kind: 'roll', payload: { v: t } }]);
          if (probe.state.pos[0] > best) { best = probe.state.pos[0]; v = t; }
        }
      }
      rolls.push({ seat, v });
      sim.ingest([{ seq: sim.lastSeq + 1, seat, kind: 'roll', payload: { v } }]);
    }
    expect(snakes.outcome(sim.state).winner).toBe(0);
    await insertRolls(code, rolls);

    await expect(host.page.getByText(/You won!.*reached 100/)).toBeVisible({ timeout: 12000 });
    await expect(guest.page.getByText(/Host won.*reached 100/)).toBeVisible({ timeout: 12000 });
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();
    await expect(host.page.getByRole('list', { name: 'Where everyone is' })).toContainText('Host: square 100');

    // play again in the same room: a new game from an empty board, with the same two people, on every screen
    await host.page.getByRole('button', { name: 'Play again' }).click();
    await expect(host.page.getByRole('button', { name: 'Play again' })).toHaveCount(0, { timeout: 8000 });
    await expect(host.page.getByRole('list', { name: 'Where everyone is' })).toContainText('Host: not on the board yet', { timeout: 8000 });
    await expect(guest.page.getByRole('list', { name: 'Where everyone is' })).toContainText('Host: not on the board yet', { timeout: 8000 });
    await expect(guest.page.getByText('Waiting for Host…')).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled();
    await closeAll([host, guest]);
  });

  test('a player who resigns is skipped and the others play on', async ({ browser }) => {
    const { people: [host, g1, g2] } = await startedRoom(browser, 'Snakes & Ladders', 3);
    await expect(g2.page.getByRole('button', { name: 'Resign' })).toBeVisible({ timeout: 8000 });
    await g2.page.getByRole('button', { name: 'Resign' }).click();
    await g2.page.getByRole('button', { name: 'Yes, resign' }).click();
    await expect(host.page.getByRole('list', { name: 'Players' })).toContainText('resigned', { timeout: 8000 });
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled();
    await host.page.getByRole('button', { name: 'Roll the dice' }).click();
    await expect(g1.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled({ timeout: 8000 });
    await g1.page.getByRole('button', { name: 'Roll the dice' }).click();
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled({ timeout: 8000 }); // seat 2 is skipped
    await closeAll([host, g1, g2]);
  });
});

test.describe('ludo', () => {
  test('a six brings a token out: the player chooses which, everyone sees it, and a six rolls again', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Ludo');
    await expect(guest.page.getByRole('group', { name: 'Ludo board' })).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByText('You are Red.')).toBeVisible();
    await expect(guest.page.getByText('You are Green.')).toBeVisible(); // two players sit opposite each other

    await insertRolls(code, [{ seat: 0, v: 6 }]);
    await expect(host.page.getByRole('group', { name: 'Choose a token to move' })).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByText('Choose a token to move.').first()).toBeVisible();
    await expect(guest.page.getByRole('group', { name: 'Choose a token to move' })).toHaveCount(0); // only the one who rolled chooses
    await expect(guest.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();

    await host.page.getByRole('button', { name: /^Move token 3/ }).click();
    for (const p of [host, guest]) {
      await expect(p.page.getByRole('img', { name: /Red token 3 of Host, 0 squares from its start/ })).toBeVisible({ timeout: 8000 });
      await expect(p.page.getByRole('img', { name: /Red token 1 of Host, in its yard/ })).toBeVisible();
    }
    // a six means the host rolls again
    await expect(host.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled();
    await expect(guest.page.getByRole('button', { name: 'Roll the dice' })).toBeDisabled();
    await closeAll([host, guest]);
  });

  test('a roll that cannot move anything passes the turn and says why; a real roll through the screen works', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Ludo');
    await expect(guest.page.getByRole('group', { name: 'Ludo board' })).toBeVisible({ timeout: 8000 });
    await insertRolls(code, [{ seat: 0, v: 3 }]); // all tokens in the yard: no move
    await expect(guest.page.getByText(/Host rolled 3: no token could move/)).toBeVisible({ timeout: 8000 });
    await expect(guest.page.getByRole('button', { name: 'Roll the dice' })).toBeEnabled();
    await guest.page.getByRole('button', { name: 'Roll the dice' }).click(); // the real dice
    const { seat } = await lastRoll(code);
    expect(seat).toBe(1);
    await expect(host.page.getByText(/Guest 1 rolled/)).toBeVisible({ timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('four players join, each gets a colour, and the board shows all four yards', async ({ browser }) => {
    const { people } = await startedRoom(browser, 'Ludo', 4);
    for (const [i, name] of ['Red', 'Blue', 'Green', 'Yellow'].entries()) {
      await expect(people[i].page.getByText(`You are ${name}.`)).toBeVisible({ timeout: 8000 });
    }
    await expect(people[3].page.getByRole('img', { name: /Yellow token 4 of Guest 3, in its yard/ })).toBeVisible();
    await closeAll(people);
  });
});

test.describe('chess', () => {
  const square = (page: Page, sq: string) => page.locator(`button[aria-label^="${sq},"]`);
  /** Click a piece, then where it goes. */
  const play = async (page: Page, from: string, to: string) => { await square(page, from).click(); await square(page, to).click(); };

  test('the board turns for black, and white\'s pieces cannot be touched by black', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    expect(await host.page.locator('[aria-label="Chess board"] button').first().getAttribute('aria-label')).toMatch(/^a8, black rook/);
    expect(await guest.page.locator('[aria-label="Chess board"] button').first().getAttribute('aria-label')).toMatch(/^h1, white rook/);
    await square(guest.page, 'e7').click(); // not black's turn
    await expect(square(guest.page, 'e7')).not.toHaveAttribute('aria-label', /selected/);
    await closeAll([host, guest]);
  });

  test('selecting a piece shows exactly its legal moves; other pieces and squares do nothing', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    await square(host.page, 'g1').click();
    await expect(host.page.locator('button[aria-label*="legal move"]')).toHaveCount(2); // Nf3, Nh3
    await expect(square(host.page, 'f3')).toHaveAttribute('aria-label', /legal move/);
    await square(host.page, 'e5').click(); // an empty square that is not a move
    await expect(host.page.locator('button[aria-label*="legal move"]')).toHaveCount(0);
    await square(host.page, 'e7').click(); // the opponent's pawn
    await expect(host.page.locator('button[aria-label*="selected"]')).toHaveCount(0);
    await square(host.page, 'e2').click();
    await expect(host.page.locator('button[aria-label*="legal move"]')).toHaveCount(2); // e3, e4
    await closeAll([host, guest]);
  });

  test('fool\'s mate: moves go across, the move list fills in, and black wins by checkmate on both screens', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    const turns: [Page, string, string][] = [[host.page, 'f2', 'f3'], [guest.page, 'e7', 'e5'], [host.page, 'g2', 'g4'], [guest.page, 'd8', 'h4']];
    for (const [page, from, to] of turns) {
      await expect(page.getByText('Your turn')).toBeVisible({ timeout: 8000 });
      await play(page, from, to);
    }
    await expect(guest.page.getByText(/You won!.*checkmate/)).toBeVisible();
    await expect(host.page.getByText(/Guest 1 won.*checkmate/)).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByRole('list', { name: 'Moves so far' })).toContainText('f3');
    await expect(host.page.getByRole('list', { name: 'Moves so far' })).toContainText('Qh4#');
    await expect(host.page.getByRole('button', { name: 'Offer a draw' })).toHaveCount(0); // nothing more to do
    await closeAll([host, guest]);
  });

  test('a pawn that reaches the last rank asks what it should become, and then becomes it', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    const line: [string, string][] = [['a2', 'a4'], ['b7', 'b5'], ['a4', 'b5'], ['g8', 'f6'], ['b5', 'b6'], ['f6', 'd5'], ['b6', 'c7'], ['d5', 'f6']];
    for (const [i, [from, to]] of line.entries()) {
      const page = i % 2 === 0 ? host.page : guest.page;
      await expect(page.getByText('Your turn')).toBeVisible({ timeout: 8000 });
      await play(page, from, to);
    }
    await expect(host.page.getByText('Your turn')).toBeVisible({ timeout: 8000 });
    await play(host.page, 'c7', 'd8');
    const dialog = host.page.getByRole('dialog', { name: 'Choose a piece for your pawn' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Cancel/ }).click(); // changing your mind sends nothing
    await expect(dialog).toHaveCount(0);
    await expect(square(host.page, 'c7')).toHaveAttribute('aria-label', /white pawn/);
    await play(host.page, 'c7', 'd8');
    await dialog.getByRole('button', { name: /Knight/ }).click();
    for (const p of [host, guest]) await expect(square(p.page, 'd8')).toHaveAttribute('aria-label', /white knight/, { timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('a draw offer: the other player sees it and can accept; making a move instead says no', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('button', { name: 'Offer a draw' })).toBeVisible({ timeout: 8000 });
    await host.page.getByRole('button', { name: 'Offer a draw' }).click();
    await expect(host.page.getByText(/You offered a draw/)).toBeVisible();
    await expect(guest.page.getByRole('alertdialog', { name: 'Draw offer' })).toContainText('offers a draw', { timeout: 8000 });

    await play(host.page, 'e2', 'e4'); // the offerer moves on: the offer is withdrawn for everyone
    await expect(guest.page.getByRole('alertdialog', { name: 'Draw offer' })).toHaveCount(0, { timeout: 8000 });
    await guest.page.getByRole('button', { name: 'Offer a draw' }).click();
    await expect(host.page.getByRole('alertdialog', { name: 'Draw offer' })).toBeVisible({ timeout: 8000 });
    await host.page.getByRole('button', { name: 'Accept the draw' }).click();
    await expect(host.page.getByText(/It is a draw.*agreed draw/)).toBeVisible();
    await expect(guest.page.getByText(/It is a draw.*agreed draw/)).toBeVisible({ timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('keyboard play: arrow keys move between squares, Enter picks up a piece and puts it down', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    await square(host.page, 'e1').focus();
    await host.page.keyboard.press('ArrowUp');          // e2
    await expect(square(host.page, 'e2')).toBeFocused();
    await host.page.keyboard.press('Enter');            // pick up the pawn
    await expect(square(host.page, 'e2')).toHaveAttribute('aria-label', /selected/);
    await host.page.keyboard.press('ArrowUp');          // e3
    await host.page.keyboard.press('ArrowUp');          // e4
    await host.page.keyboard.press('Enter');            // put it down
    await expect(square(guest.page, 'e4')).toHaveAttribute('aria-label', /white pawn/, { timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('resigning ends the game for both, after asking first', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('button', { name: 'Resign' })).toBeVisible({ timeout: 8000 });
    await host.page.getByRole('button', { name: 'Resign', exact: true }).click();
    await host.page.getByRole('button', { name: 'Yes, resign' }).click();
    await expect(guest.page.getByText(/You won!.*resigned/)).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByText(/Guest 1 won.*resigned/)).toBeVisible();
    await closeAll([host, guest]);
  });

  test('reloading brings back the position, whose turn it is, and the move list', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Chess');
    await expect(guest.page.getByRole('group', { name: 'Chess board' })).toBeVisible({ timeout: 8000 });
    await play(host.page, 'e2', 'e4');
    await expect(guest.page.getByText('Your turn')).toBeVisible({ timeout: 8000 });
    await play(guest.page, 'e7', 'e5');
    await expect(host.page.getByText('Your turn')).toBeVisible({ timeout: 8000 });
    await guest.page.reload();
    await expect(square(guest.page, 'e5')).toHaveAttribute('aria-label', /black pawn/);
    await expect(square(guest.page, 'e4')).toHaveAttribute('aria-label', /white pawn/);
    await expect(guest.page.getByRole('list', { name: 'Moves so far' })).toContainText('e5');
    await expect(guest.page.getByText('Waiting for Host…')).toBeVisible();
    await closeAll([host, guest]);
  });
});
