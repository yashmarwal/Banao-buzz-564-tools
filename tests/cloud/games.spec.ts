import { test, expect, type Page } from '@playwright/test';
import { person } from './helpers';
import { callAs, sql } from './backend';
import { closeAll, hostGame, joinGame, startedRoom } from './gamehelpers';

/** The room system, end to end, through tic-tac-toe: real players in separate windows, against the real database rules. */
const cell = (page: Page, row: number, col: number, state = 'empty') => page.getByRole('button', { name: `Row ${row}, column ${col}: ${state}` });

test.describe('game rooms: getting a game going', () => {
  test('host opens a room, a friend joins from the link, the host starts, and both see the board', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await hostGame(host.page, 'Tic-tac-toe', 'Asha');

    await expect(host.page.getByText(code.toUpperCase(), { exact: true })).toBeVisible();
    await expect(host.page.getByLabel('Link to share').first()).toHaveValue(new RegExp(`/g/${code}$`));
    await expect(host.page.getByRole('button', { name: 'Start the game' })).toBeDisabled(); // alone
    await expect(host.page.getByText('Waiting for at least one more player.')).toBeVisible();

    await joinGame(guest.page, code, 'Ravi');
    await expect(guest.page.getByText('Waiting for the host to start the game…')).toBeVisible();
    await expect(host.page.getByRole('list', { name: 'Players' })).toContainText('Ravi', { timeout: 8000 }); // the host's screen updates by itself
    await expect(host.page.getByRole('button', { name: 'Start the game' })).toBeEnabled();

    await host.page.getByRole('button', { name: 'Start the game' }).click();
    await expect(host.page.getByRole('group', { name: 'Tic-tac-toe board' })).toBeVisible();
    await expect(guest.page.getByRole('group', { name: 'Tic-tac-toe board' })).toBeVisible({ timeout: 8000 }); // the guest's screen follows
    await expect(host.page.getByText('Your turn')).toBeVisible();
    await expect(guest.page.getByText('Waiting for Asha…')).toBeVisible();
    await closeAll([host, guest]);
  });

  test('a code or a pasted link in the lobby takes you to the game', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await hostGame(host.page, 'Tic-tac-toe', 'Asha');
    await guest.page.goto('/share/games');
    await guest.page.getByLabel('Game code or link').fill(`http://localhost:3300/g/${code.toUpperCase()}`);
    await guest.page.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(guest.page.getByRole('heading', { name: /Join a game of Tic-tac-toe/ })).toBeVisible();
    await closeAll([host, guest]);
  });

  test('a guest can leave before it starts; the host can delete the room and everyone is told it is gone', async ({ browser }) => {
    const host = await person(browser, 'host');
    const guest = await person(browser, 'guest');
    const code = await hostGame(host.page, 'Tic-tac-toe', 'Asha');
    await joinGame(guest.page, code, 'Ravi');
    await guest.page.getByRole('button', { name: 'Leave', exact: true }).click();
    await expect(guest.page).toHaveURL(/\/share\/games$/);
    await expect(host.page.getByText('Waiting for someone to join…')).toBeVisible({ timeout: 8000 });

    await host.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await host.page.getByRole('button', { name: 'Keep it' }).click();
    await expect(host.page.getByRole('button', { name: 'Start the game' })).toBeVisible(); // asking is not deleting
    await host.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await host.page.getByRole('button', { name: 'Yes, delete it' }).click();
    await expect(host.page).toHaveURL(/\/share\/games$/);
    await guest.page.goto(`/g/${code}`);
    await expect(guest.page.getByRole('alert').getByText('Not found')).toBeVisible();
    await closeAll([host, guest]);
  });

  test('someone hosts one game at a time, and is told so in words', async ({ browser }) => {
    const host = await person(browser, 'host');
    await hostGame(host.page, 'Tic-tac-toe', 'Asha');
    await host.page.goto('/share/games');
    await expect(host.page.getByRole('heading', { name: 'Your games' })).toBeVisible();
    await host.page.getByLabel('Your name in the game').fill('Asha');
    await host.page.getByRole('button', { name: 'Start a room' }).click();
    await expect(host.page.getByRole('alert').getByText('You are already hosting a game')).toBeVisible();
    await host.context.close();
  });

  test('once a game has started a stranger cannot join, and says why', async ({ browser }) => {
    const { code, people } = await startedRoom(browser, 'Tic-tac-toe');
    const stranger = await person(browser, 'stranger');
    await stranger.page.goto(`/g/${code}`);
    await expect(stranger.page.getByText('This game has already started')).toBeVisible();
    await expect(stranger.page.getByRole('group', { name: 'Tic-tac-toe board' })).toHaveCount(0);
    await closeAll([...people, stranger]);
  });

  test('signed out, the game page asks you to sign in', async ({ browser }) => {
    const ghost = await person(browser, 'ghost', { signedIn: false });
    await ghost.page.goto('/g/abcdef');
    await expect(ghost.page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
    await ghost.context.close();
  });
});

test.describe('tic-tac-toe: playing', () => {
  test('players take turns on their own screens and the host wins with a row', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await expect(guest.page.getByRole('group', { name: 'Tic-tac-toe board' })).toBeVisible({ timeout: 8000 });

    // the guest cannot move on the host's turn
    await expect(cell(guest.page, 1, 1)).toBeDisabled();
    await cell(host.page, 1, 1).click();
    await expect(cell(host.page, 1, 1, 'X')).toBeVisible();
    await expect(cell(guest.page, 1, 1, 'X')).toBeVisible({ timeout: 8000 }); // arrives by itself
    await expect(guest.page.getByText('Your turn')).toBeVisible();
    await expect(cell(host.page, 2, 2)).toBeDisabled(); // and now the host waits

    await cell(guest.page, 2, 1).click();
    await cell(host.page, 1, 2).click();
    await cell(guest.page, 2, 2).click();
    await cell(host.page, 1, 3).click();
    await expect(host.page.getByText(/You won!.*three in a row/)).toBeVisible();
    await expect(guest.page.getByText(/Asha won|Host won/)).toBeVisible({ timeout: 8000 });
    await expect(host.page.getByRole('button', { name: 'Resign' })).toHaveCount(0);
    await expect(cell(guest.page, 3, 3)).toBeDisabled(); // nothing more can be played

    // the room closes for good: the host may host again
    await expect.poll(async () => (await sql('select status from cloud_rooms where id = $1', [code]))[0].status, { timeout: 8000 }).toBe('finished');
    await closeAll([host, guest]);
  });

  test('a full board with no line is a draw, for both players', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    // X O X / X O O / O X X
    const order: [Page, number, number][] = [
      [host.page, 1, 1], [guest.page, 1, 2], [host.page, 1, 3], [guest.page, 2, 2], [host.page, 2, 1], [guest.page, 2, 3], [host.page, 3, 2], [guest.page, 3, 1], [host.page, 3, 3]
    ];
    for (const [page, r, c] of order) {
      await expect(cell(page, r, c)).toBeEnabled({ timeout: 8000 });
      await cell(page, r, c).click();
    }
    await expect(host.page.getByText(/It is a draw/)).toBeVisible();
    await expect(guest.page.getByText(/It is a draw/)).toBeVisible({ timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('resigning gives the game to the other player, after asking first', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await expect(guest.page.getByRole('button', { name: 'Resign' })).toBeVisible({ timeout: 8000 });
    await guest.page.getByRole('button', { name: 'Resign' }).click();
    await guest.page.getByRole('button', { name: 'Keep playing' }).click();
    await expect(guest.page.getByRole('button', { name: 'Resign' })).toBeVisible();
    await guest.page.getByRole('button', { name: 'Resign' }).click();
    await guest.page.getByRole('button', { name: 'Yes, resign' }).click();
    await expect(host.page.getByText(/You won!.*resigned/)).toBeVisible({ timeout: 8000 });
    await expect(guest.page.getByText(/won.*resigned/)).toBeVisible();
    await closeAll([host, guest]);
  });

  test('reloading in the middle of a game brings back exactly the same position', async ({ browser }) => {
    const { people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await cell(host.page, 2, 2).click();
    await expect(cell(guest.page, 2, 2, 'X')).toBeVisible({ timeout: 8000 });
    await cell(guest.page, 1, 1).click();
    await expect(cell(host.page, 1, 1, 'O')).toBeVisible({ timeout: 8000 });

    await guest.page.reload();
    await expect(cell(guest.page, 2, 2, 'X')).toBeVisible();
    await expect(cell(guest.page, 1, 1, 'O')).toBeVisible();
    await expect(guest.page.getByText('Waiting for Host…')).toBeVisible();
    await host.page.reload();
    await expect(host.page.getByText('Your turn')).toBeVisible();
    await closeAll([host, guest]);
  });

  test('a cheat is ignored by everyone: moving out of turn or onto a taken square changes nothing, and a claimed seat is not believed', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await expect(guest.page.getByRole('group', { name: 'Tic-tac-toe board' })).toBeVisible({ timeout: 8000 });
    await cell(host.page, 2, 2).click();
    await expect(cell(guest.page, 2, 2, 'X')).toBeVisible({ timeout: 8000 });

    // it is now the guest's turn. The host sneaks in two more moves by calling the server directly.
    let last = (await sql('select max(seq)::int as n from cloud_room_moves where room_id = $1', [code]))[0].n;
    const outOfTurn = await callAs(host.user, 'submit_move', { p_code: code, p_seq: last + 1, p_kind: 'move', p_payload: { cell: 0 } });
    const onTaken = await callAs(host.user, 'submit_move', { p_code: code, p_seq: last + 2, p_kind: 'move', p_payload: { cell: 4 } });
    expect([outOfTurn.status, onTaken.status]).toEqual([200, 200]); // the server only keeps the order; it is the rules that say no
    // the guest also lies about who they are: a legal move, claiming to be seat 0
    const claim = await callAs(guest.user, 'submit_move', { p_code: code, p_seq: last + 3, p_kind: 'move', p_payload: { seat: 0, cell: 8 } });
    expect(claim.status).toBe(200);
    last += 3;

    for (const p of [host, guest]) {
      await p.page.reload();
      await expect(cell(p.page, 2, 2, 'X')).toBeVisible();
      await expect(cell(p.page, 1, 1, 'empty')).toBeVisible(); // the host's cheats did nothing
      await expect(cell(p.page, 3, 3, 'O')).toBeVisible(); // the move counted for the guest (O), whatever it claimed
    }
    await expect(host.page.getByText('Your turn')).toBeVisible(); // the honest game carries on: it is the host's turn
    await cell(host.page, 1, 1).click();
    await expect(cell(guest.page, 1, 1, 'X')).toBeVisible({ timeout: 8000 });
    await closeAll([host, guest]);
  });

  test('two clicks at the same moment: one is accepted, the other is told the game moved on', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await expect(guest.page.getByRole('group', { name: 'Tic-tac-toe board' })).toBeVisible({ timeout: 8000 });
    const last = (await sql('select max(seq)::int as n from cloud_room_moves where room_id = $1', [code]))[0].n;
    const [a, b] = await Promise.all([
      callAs(host.user, 'submit_move', { p_code: code, p_seq: last + 1, p_kind: 'move', p_payload: { cell: 0 } }),
      callAs(guest.user, 'submit_move', { p_code: code, p_seq: last + 1, p_kind: 'move', p_payload: { cell: 1 } })
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 400]);
    expect([a.body?.message, b.body?.message].filter(Boolean)).toEqual(['bad_seq']);
    await closeAll([host, guest]);
  });

  test('the game list shows where you are, and a finished game can be deleted by its host', async ({ browser }) => {
    const { code, people: [host, guest] } = await startedRoom(browser, 'Tic-tac-toe');
    await guest.page.getByRole('button', { name: 'Resign' }).click();
    await guest.page.getByRole('button', { name: 'Yes, resign' }).click();
    await expect(host.page.getByText(/You won!/)).toBeVisible({ timeout: 8000 });
    await host.page.goto('/share/games');
    await expect(host.page.getByText('Finished')).toBeVisible();
    await host.page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(host.page.getByRole('heading', { name: 'Your games' })).toHaveCount(0);
    expect((await sql('select count(*)::int as n from cloud_rooms where id = $1', [code]))[0].n).toBe(0);
    await closeAll([host, guest]);
  });
});
