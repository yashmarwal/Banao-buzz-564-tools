/**
 * Phase 51 (database): leaving in the middle of a game. Only a player can leave themselves, or take out a player who has
 * been away a while. The game carries on with the rest. A room ends when nobody is left in it. A rematch takes only the
 * people still there, and the seats close up.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, host, p2, p3, stranger;
const rejects = (promise, expected) => assert.rejects(promise, (e) => e.message === expected, `expected ${expected}`);

before(async () => {
  h = await createDb();
  [host, p2, p3, stranger] = await Promise.all(['host', 'p2', 'p3', 'stranger'].map((n) => h.user(n)));
});
after(async () => { await h.close(); });

async function room(game = 'snakes', players = [p2, p3]) {
  await h.sql('delete from cloud_rooms where host = $1', [host]);
  const { code } = await h.rpc(host, 'create_room', { p_game: game, p_max: 4, p_name: 'Host' });
  for (const [i, u] of players.entries()) await h.rpc(u, 'join_room', { p_code: code, p_name: `Player ${i + 2}` });
  await h.rpc(host, 'start_room', { p_code: code });
  return code;
}
const awayFor = (user, code, minutes = 10) =>
  h.sql('update cloud_room_players set last_seen = now() - make_interval(mins => $3) where room_id = $1 and user_id = $2', [code, user, minutes]);
const logOf = async (code) => (await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 })).moves;
const seqAfterLast = async (code) => (await h.rpc(host, 'get_moves', { p_code: code, p_after: -1 })).last_seq + 1;

describe('Phase 51 — who may write a player out of the game', () => {
  it('a player may leave themselves', async () => {
    const code = await room();
    await h.rpc(p2, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 1 });
    const leaves = (await logOf(code)).filter((m) => m.kind === 'leave');
    assert.equal(leaves.length, 1);
    assert.equal(leaves[0].seat, 1);
  });

  it('a player who is still here cannot be taken out by someone else', async () => {
    const code = await room();
    await rejects(h.rpc(host, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 2 }), 'forbidden');
  });

  it('someone who has been away for a while can be taken out by a player who is here', async () => {
    const code = await room();
    await awayFor(p3, code);
    await h.rpc(host, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 2 });
    assert.equal((await logOf(code)).filter((m) => m.kind === 'leave' && m.seat === 2).length, 1);
  });

  it('a stranger is not in the room and cannot write anyone out', async () => {
    const code = await room();
    await rejects(h.rpc(stranger, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 1 }), 'forbidden');
  });

  it('a player who has already left is not written out again', async () => {
    const code = await room();
    await h.rpc(p2, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 1 });
    await awayFor(p2, code); // they have gone; the host can now take them out, and it is refused: already done
    await rejects(h.rpc(host, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 1 }), 'already_done');
  });
});

describe('Phase 51 — the game carries on with the people still there', () => {
  it('with three players, one leaves in the middle: the room keeps playing and the others can still move', async () => {
    const code = await room('snakes', [p2, p3]);
    await h.rpc(p3, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 2 });
    const view = await h.rpc(host, 'get_room', { p_code: code });
    assert.equal(view.status, 'playing', 'still in play');
    await h.rpc(host, 'roll_dice', { p_code: code, p_seq: await seqAfterLast(code) });
    const rolls = (await logOf(code)).filter((m) => m.kind === 'roll');
    assert.equal(rolls.length, 1, 'the next roll is accepted');
  });
});

describe('Phase 51 — a room ends when nobody is left in it', () => {
  it('when the last player leaves, the room is over', async () => {
    const code = await room('snakes', [p2]);
    await h.rpc(p2, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 1 });
    await h.rpc(host, 'leave_game', { p_code: code, p_seq: await seqAfterLast(code), p_seat: 0 });
    assert.equal((await h.rpc(host, 'get_room', { p_code: code })).status, 'finished');
  });

  it('when everyone has been away, the room ends the moment someone looks at it again', async () => {
    const code = await room('snakes', [p2]);
    await awayFor(host, code);
    await awayFor(p2, code);
    const seen = await h.rpc(p2, 'get_moves', { p_code: code, p_after: -1 });
    assert.equal(seen.status, 'finished', 'nobody else was there, so the room ended');
  });

  it('one player still here keeps the room going, however long the others have been away', async () => {
    const code = await room('snakes', [p2]);
    await awayFor(host, code);
    const seen = await h.rpc(p2, 'get_moves', { p_code: code, p_after: -1 });
    assert.equal(seen.status, 'playing');
  });
});

describe('Phase 51 — a rematch takes only the people still there', () => {
  it('after a game ends, two people still here start the next game; the one who left is no longer in the room', async () => {
    const code = await room('snakes', [p2, p3]);
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: await seqAfterLast(code), p_kind: 'end', p_payload: { winner: 0 } });
    await awayFor(p3, code);
    const view = await h.rpc(p2, 'restart_room', { p_code: code });
    assert.equal(view.status, 'playing');
    assert.equal(view.players.length, 2, 'the away player was taken out');
    assert.deepEqual(view.players.map((p) => p.seat), [0, 1], 'seats close up');
  });

  it('a rematch needs at least two people still here', async () => {
    const code = await room('snakes', [p2]);
    await h.rpc(host, 'submit_move', { p_code: code, p_seq: await seqAfterLast(code), p_kind: 'end', p_payload: { winner: 0 } });
    await awayFor(p2, code);
    await rejects(h.rpc(host, 'restart_room', { p_code: code }), 'away');
  });
});
