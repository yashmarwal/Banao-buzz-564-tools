/**
 * Phase 46 (database): play again in the same room. Only someone sitting in the room can start the next game, only
 * once the game has finished; the next game's start entry takes the next number in the log and carries a seed.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, host, p2, stranger;
const rejects = (promise, expected) => assert.rejects(promise, (e) => e.message === expected, `expected ${expected}`);

before(async () => {
  h = await createDb();
  [host, p2, stranger] = await Promise.all(['host', 'p2', 'stranger'].map((n) => h.user(n)));
});
after(async () => { await h.close(); });

async function startedRoom() {
  await h.sql('delete from cloud_rooms where host = $1', [host]);
  const { code } = await h.rpc(host, 'create_room', { p_game: 'tictactoe', p_max: 2, p_name: 'Host' });
  await h.rpc(p2, 'join_room', { p_code: code, p_name: 'Player 2' });
  await h.rpc(host, 'start_room', { p_code: code });
  return code;
}

describe('Phase 46 — the first game gets a seed', () => {
  it('start_room stores a whole-number seed on the start entry', async () => {
    const code = await startedRoom();
    const { moves } = await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 });
    const first = moves[0];
    assert.equal(first.kind, 'start');
    assert.equal(first.seq, 0);
    assert.ok(Number.isInteger(first.payload.seed), 'seed is a whole number');
    assert.ok(first.payload.seed >= 0 && first.payload.seed < 1000000000);
  });
});

describe('Phase 46 — play again', () => {
  it('cannot start another game while the game is still going', async () => {
    const code = await startedRoom();
    await rejects(h.rpc(host, 'restart_room', { p_code: code }), 'not_over');
  });

  it('only someone in the room can start it, and only once the game has finished', async () => {
    const code = await startedRoom();
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    await rejects(h.rpc(stranger, 'restart_room', { p_code: code }), 'forbidden');
  });

  it('after the game has finished, any player can start the next one: a new start entry with a new seed, after the old game', async () => {
    const code = await startedRoom();
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    const view = await h.rpc(p2, 'restart_room', { p_code: code });
    assert.equal(view.status, 'playing');

    const { moves, status } = await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 });
    assert.equal(status, 'playing');
    const starts = moves.filter((m) => m.kind === 'start');
    assert.equal(starts.length, 2, 'the old start and the new one, both kept');
    assert.equal(starts[1].seq, 2, 'the new start takes the next number after the old game (its end is 1)');
    assert.ok(Number.isInteger(starts[1].payload.seed));
  });

  it('moves in the new game continue the numbering, and a stale number is refused', async () => {
    const code = await startedRoom();
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    await h.rpc(host, 'restart_room', { p_code: code });
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 3, p_kind: 'move', p_payload: { cell: 4 } });
    await rejects(h.rpc(p2, 'submit_move', { p_code: code, p_seq: 3, p_kind: 'move', p_payload: { cell: 0 } }), 'bad_seq');
  });
});

describe('Phase 46 — play again needs everyone still in the room', () => {
  const awayFor = (user, code, minutes) =>
    h.sql("update cloud_room_players set last_seen = now() - make_interval(mins => $3) where room_id = $1 and user_id = $2", [code, user, minutes]);

  it('the room says who is present: everyone who has looked at the game recently', async () => {
    const code = await startedRoom();
    const { present } = await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 });
    assert.deepEqual(present, [0, 1]);
  });

  it('a rematch is refused while a player has been away too long, and says why', async () => {
    const code = await startedRoom();
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    await awayFor(p2, code, 10);
    await rejects(h.rpc(host, 'restart_room', { p_code: code }), 'away');
    const { present } = await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 });
    assert.deepEqual(present, [0], 'the player who left is no longer present');
  });

  it('a player coming back (reading the game again) makes the rematch possible', async () => {
    const code = await startedRoom();
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    await awayFor(p2, code, 10);
    await h.rpc(p2, 'get_moves', { p_code: code, p_after: -1 });
    const view = await h.rpc(host, 'restart_room', { p_code: code });
    assert.equal(view.status, 'playing');
  });
});
