/**
 * Phase 28: game rooms as database rules on a real Postgres: who may create, join, start and move; the append-only move
 * log with strict ordering; dice rolled by the database; rooms that expire and delete cleanly.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from './lib/pg-harness.mjs';

let h, host, p2, p3, p4, p5, stranger;
const code = (promise, expected, detail) => assert.rejects(promise, (e) => e.message === expected && (detail === undefined || e.detail === detail), `expected ${expected}`);

before(async () => {
  h = await createDb();
  [host, p2, p3, p4, p5, stranger] = await Promise.all(['host', 'p2', 'p3', 'p4', 'p5', 'stranger'].map((n) => h.user(n)));
});
after(async () => { await h.close(); });

const clearRooms = (...users) => Promise.all(users.map((u) => h.sql('delete from cloud_rooms where host = $1', [u])));
async function room(game = 'tictactoe', max = 2, hostUser = host) {
  await clearRooms(hostUser);
  return (await h.rpc(hostUser, 'create_room', { p_game: game, p_max: max, p_name: 'Host' })).code;
}
async function started(game = 'tictactoe', max = 2, joiners = [p2]) {
  const c = await room(game, max);
  for (const [i, u] of joiners.entries()) await h.rpc(u, 'join_room', { p_code: c, p_name: `Player ${i + 2}` });
  await h.rpc(host, 'start_room', { p_code: c });
  return c;
}

describe('Phase 28 — rooms: making and joining', () => {
  it('makes a room, puts the host in seat 0, and gives back a short code', async () => {
    const made = await h.rpc(host, 'create_room', { p_game: 'tictactoe', p_max: 2, p_name: '  Asha  ' }).catch(async () => { await clearRooms(host); return h.rpc(host, 'create_room', { p_game: 'tictactoe', p_max: 2, p_name: '  Asha  ' }); });
    assert.match(made.code, /^[a-z2-9]{6}$/);
    const view = await h.rpc(host, 'get_room', { p_code: made.code });
    assert.equal(view.game, 'tictactoe');
    assert.equal(view.status, 'waiting');
    assert.equal(view.my_seat, 0);
    assert.deepEqual(view.players, [{ seat: 0, name: 'Asha' }]);
  });

  it('only knows the four games, with the right number of players for each', async () => {
    await clearRooms(host);
    await code(h.rpc(host, 'create_room', { p_game: 'checkers', p_max: 2, p_name: 'x' }), 'invalid', 'game');
    for (const [game, max] of [['tictactoe', 3], ['chess', 4], ['snakes', 1], ['snakes', 5], ['ludo', 1], ['ludo', 5], ['tictactoe', null]]) {
      await code(h.rpc(host, 'create_room', { p_game: game, p_max: max, p_name: 'x' }), 'invalid', 'players');
    }
    for (const [game, max] of [['tictactoe', 2], ['chess', 2], ['snakes', 2], ['snakes', 4], ['ludo', 3], ['ludo', 4]]) {
      await clearRooms(host);
      assert.ok((await h.rpc(host, 'create_room', { p_game: game, p_max: max, p_name: 'x' })).code);
    }
  });

  it('checks the name that is shown to other players', async () => {
    await clearRooms(host);
    await code(h.rpc(host, 'create_room', { p_game: 'chess', p_max: 2, p_name: '   ' }), 'invalid', 'name');
    await code(h.rpc(host, 'create_room', { p_game: 'chess', p_max: 2, p_name: 'n'.repeat(31) }), 'invalid', 'name');
    assert.ok((await h.rpc(host, 'create_room', { p_game: 'chess', p_max: 2, p_name: 'n'.repeat(30) })).code);
  });

  it('lets someone host one unfinished game at a time', async () => {
    await clearRooms(host);
    const first = (await h.rpc(host, 'create_room', { p_game: 'chess', p_max: 2, p_name: 'H' })).code;
    await code(h.rpc(host, 'create_room', { p_game: 'ludo', p_max: 4, p_name: 'H' }), 'limit_reached', 'rooms');
    await h.rpc(host, 'delete_room', { p_code: first });
    assert.ok((await h.rpc(host, 'create_room', { p_game: 'ludo', p_max: 4, p_name: 'H' })).code);
  });

  it('seats people in order, gives a returning player the same seat, and stops when full', async () => {
    const c = await room('ludo', 3);
    assert.equal((await h.rpc(p2, 'join_room', { p_code: c, p_name: 'Two' })).my_seat, 1);
    assert.equal((await h.rpc(p2, 'join_room', { p_code: c, p_name: 'Two again' })).my_seat, 1);
    assert.equal((await h.rpc(p3, 'join_room', { p_code: c, p_name: 'Three' })).my_seat, 2);
    await code(h.rpc(p4, 'join_room', { p_code: c, p_name: 'Four' }), 'full');
    const view = await h.rpc(host, 'get_room', { p_code: c });
    assert.deepEqual(view.players.map((p) => p.seat), [0, 1, 2]);
    assert.deepEqual(view.players.map((p) => p.name), ['Host', 'Two', 'Three']);
  });

  it('does not find a room that does not exist or has expired', async () => {
    await code(h.rpc(p2, 'join_room', { p_code: 'zzzzzz', p_name: 'x' }), 'not_found');
    await code(h.rpc(p2, 'get_room', { p_code: 'zzzzzz' }), 'not_found');
    const c = await room();
    await h.sql("update cloud_rooms set expires_at = now() - interval '1 second' where id = $1", [c]);
    await code(h.rpc(p2, 'join_room', { p_code: c, p_name: 'x' }), 'not_found');
  });

  it('is for signed-in people only', async () => {
    for (const [fn, args] of [['create_room', { p_game: 'chess', p_max: 2, p_name: 'x' }], ['join_room', { p_code: 'abcdef', p_name: 'x' }], ['get_room', { p_code: 'abcdef' }], ['my_rooms', {}]]) {
      await assert.rejects(h.rpc(null, fn, args), /permission denied/, fn);
    }
  });
});

describe('Phase 28 — rooms: starting', () => {
  it('only the host starts, and not before there are two players', async () => {
    const c = await room('snakes', 4);
    await code(h.rpc(host, 'start_room', { p_code: c }), 'not_ready');
    await h.rpc(p2, 'join_room', { p_code: c, p_name: 'Two' });
    await code(h.rpc(p2, 'start_room', { p_code: c }), 'forbidden');
    await code(h.rpc(stranger, 'start_room', { p_code: c }), 'forbidden');
    const view = await h.rpc(host, 'start_room', { p_code: c });
    assert.equal(view.status, 'playing');
    await code(h.rpc(host, 'start_room', { p_code: c }), 'started');
  });

  it('a started game takes no more players, and strangers cannot even look in', async () => {
    const c = await started();
    await code(h.rpc(p3, 'join_room', { p_code: c, p_name: 'Late' }), 'started');
    await code(h.rpc(stranger, 'get_room', { p_code: c }), 'started');
    await code(h.rpc(stranger, 'get_moves', { p_code: c, p_after: -1 }), 'forbidden');
  });

  it('a waiting room can be looked at by someone who is thinking of joining, without any game data', async () => {
    const c = await room('ludo', 4);
    const view = await h.rpc(stranger, 'get_room', { p_code: c });
    assert.equal(view.my_seat, null);
    assert.equal(view.game, 'ludo');
    assert.equal(view.players.length, 1);
    assert.ok(!JSON.stringify(view).includes(host), 'no account ids');
  });

  it('players can leave a waiting room, and the seats close up behind them', async () => {
    const c = await room('ludo', 4);
    await h.rpc(p2, 'join_room', { p_code: c, p_name: 'Two' });
    await h.rpc(p3, 'join_room', { p_code: c, p_name: 'Three' });
    await h.rpc(p2, 'leave_room', { p_code: c });
    const view = await h.rpc(host, 'get_room', { p_code: c });
    assert.deepEqual(view.players, [{ seat: 0, name: 'Host' }, { seat: 1, name: 'Three' }]);
    assert.equal((await h.rpc(p3, 'get_room', { p_code: c })).my_seat, 1);
    await code(h.rpc(host, 'leave_room', { p_code: c }), 'forbidden'); // the host deletes the room instead
    await code(h.rpc(stranger, 'leave_room', { p_code: c }), 'forbidden');
  });
});

describe('Phase 28 — the move log', () => {
  it('starts with a start entry, and each move must be the very next number', async () => {
    const c = await started();
    const first = await h.rpc(host, 'get_moves', { p_code: c, p_after: -1 });
    assert.equal(first.status, 'playing');
    assert.deepEqual(first.moves.map((m) => [m.seq, m.kind]), [[0, 'start']]);
    assert.equal(first.last_seq, 0);

    assert.deepEqual(await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: { cell: 4 } }), { seq: 1 });
    await code(h.rpc(p2, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: { cell: 0 } }), 'bad_seq'); // someone else got there first
    await code(h.rpc(p2, 'submit_move', { p_code: c, p_seq: 5, p_kind: 'move', p_payload: {} }), 'bad_seq');
    await h.rpc(p2, 'submit_move', { p_code: c, p_seq: 2, p_kind: 'move', p_payload: { cell: 0 } });
    const log = await h.rpc(p2, 'get_moves', { p_code: c, p_after: -1 });
    assert.deepEqual(log.moves.map((m) => [m.seq, m.seat, m.kind]), [[0, null, 'start'], [1, 0, 'move'], [2, 1, 'move']]);
    assert.deepEqual(log.moves[1].payload, { cell: 4 });
  });

  it('gives back only what is new when asked after a number', async () => {
    const c = await started();
    await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: { cell: 1 } });
    await h.rpc(p2, 'submit_move', { p_code: c, p_seq: 2, p_kind: 'move', p_payload: { cell: 2 } });
    const news = await h.rpc(host, 'get_moves', { p_code: c, p_after: 1 });
    assert.deepEqual(news.moves.map((m) => m.seq), [2]);
    assert.deepEqual((await h.rpc(host, 'get_moves', { p_code: c, p_after: 2 })).moves, []);
  });

  it('records which seat made each entry from who called, never from what they claim', async () => {
    const c = await started();
    await h.rpc(p2, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: { seat: 0, cell: 3 } }); // claims to be seat 0
    const log = await h.rpc(host, 'get_moves', { p_code: c, p_after: 0 });
    assert.equal(log.moves[0].seat, 1);
  });

  it('only people in the room can move, and only once the game has started', async () => {
    const waiting = await room();
    await h.rpc(p2, 'join_room', { p_code: waiting, p_name: 'Two' });
    await code(h.rpc(host, 'submit_move', { p_code: waiting, p_seq: 1, p_kind: 'move', p_payload: {} }), 'not_started');
    const c = await started();
    await code(h.rpc(stranger, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: {} }), 'forbidden');
    await code(h.rpc(stranger, 'roll_dice', { p_code: c, p_seq: 1 }), 'forbidden');
  });

  it('only accepts the kinds of entry the games use, with a small object as the detail', async () => {
    const c = await started();
    await code(h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'cheat', p_payload: {} }), 'invalid', 'kind');
    await code(h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'roll', p_payload: { v: 6 } }), 'invalid', 'kind'); // rolls come from the database only
    await code(h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: '"text"' }), 'invalid', 'payload');
    await code(h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: [1, 2] }), 'invalid', 'payload');
    await code(h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: { big: 'x'.repeat(1001) } }), 'invalid', 'payload');
    for (const kind of ['move', 'resign', 'offer_draw', 'accept_draw']) {
      const seq = (await h.rpc(host, 'get_moves', { p_code: c, p_after: 0 })).last_seq + 1;
      await h.rpc(host, 'submit_move', { p_code: c, p_seq: seq, p_kind: kind, p_payload: {} });
    }
  });

  it('the database rolls the dice: fair, from 1 to 6, only for players in the room', async () => {
    const c = await started();
    const counts = [0, 0, 0, 0, 0, 0];
    for (let i = 1; i <= 600; i++) {
      const rolled = await h.rpc(host, 'roll_dice', { p_code: c, p_seq: i });
      assert.equal(rolled.seq, i);
      assert.ok(rolled.v >= 1 && rolled.v <= 6 && Number.isInteger(rolled.v));
      counts[rolled.v - 1]++;
    }
    for (const n of counts) assert.ok(n > 60 && n < 150, `a die this uneven is not fair: ${counts}`);
    const log = await h.rpc(host, 'get_moves', { p_code: c, p_after: 598 });
    assert.deepEqual(log.moves.map((m) => m.kind), ['roll', 'roll']);
    assert.ok(log.moves.every((m) => m.payload.v >= 1 && m.payload.v <= 6));
    await code(h.rpc(host, 'roll_dice', { p_code: c, p_seq: 5 }), 'bad_seq');
  });

  it('marks a game finished when asked, and then takes nothing more', async () => {
    const c = await started();
    await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'end', p_payload: { winner: 0 } });
    assert.equal((await h.rpc(host, 'get_moves', { p_code: c, p_after: 0 })).status, 'finished');
    await code(h.rpc(p2, 'submit_move', { p_code: c, p_seq: 2, p_kind: 'move', p_payload: {} }), 'closed');
    await code(h.rpc(p2, 'roll_dice', { p_code: c, p_seq: 2 }), 'closed');
    // a finished game no longer stops its host from hosting another
    assert.ok((await h.rpc(host, 'create_room', { p_game: 'chess', p_max: 2, p_name: 'H' })).code);
  });

  it('a game cannot grow without end', async () => {
    const c = await started();
    await h.sql("update cloud.limits set value = 3 where name = 'room_max_moves'");
    try {
      await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: {} });
      await h.rpc(p2, 'submit_move', { p_code: c, p_seq: 2, p_kind: 'move', p_payload: {} });
      await h.rpc(host, 'submit_move', { p_code: c, p_seq: 3, p_kind: 'move', p_payload: {} });
      await code(h.rpc(p2, 'submit_move', { p_code: c, p_seq: 4, p_kind: 'move', p_payload: {} }), 'full');
    } finally {
      await h.sql("update cloud.limits set value = 2000 where name = 'room_max_moves'");
    }
  });

  it('every move keeps the room alive for another day', async () => {
    const c = await started();
    await h.sql("update cloud_rooms set expires_at = now() + interval '1 hour' where id = $1", [c]);
    await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: {} });
    const [{ hours }] = await h.sql("select round(extract(epoch from (expires_at - now())) / 3600)::int as hours from cloud_rooms where id = $1", [c]);
    assert.equal(hours, 24);
  });
});

describe('Phase 28 — tidying and looking after rooms', () => {
  it('lists the rooms I am in, not other people\'s', async () => {
    const c = await started();
    const mine = await h.rpc(p2, 'my_rooms');
    assert.deepEqual(mine.map((r) => [r.code, r.game, r.status, r.players]), [[c, 'tictactoe', 'playing', 2]]);
    assert.deepEqual(await h.rpc(stranger, 'my_rooms'), []);
  });

  it('only the host can delete a room, and the log and seats go with it', async () => {
    const c = await started();
    await h.rpc(host, 'submit_move', { p_code: c, p_seq: 1, p_kind: 'move', p_payload: {} });
    await code(h.rpc(p2, 'delete_room', { p_code: c }), 'forbidden');
    await h.rpc(host, 'delete_room', { p_code: c });
    assert.equal((await h.sql('select count(*)::int as n from cloud_room_moves where room_id = $1', [c]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_room_players where room_id = $1', [c]))[0].n, 0);
  });

  it('rooms last a day after the last move, and the clean-up job removes expired ones with everything in them', async () => {
    const old = await started();
    await h.sql("update cloud_rooms set expires_at = now() - interval '1 minute' where id = $1", [old]);
    await h.sql('select cloud.purge_expired()');
    assert.equal((await h.sql('select count(*)::int as n from cloud_rooms where id = $1', [old]))[0].n, 0);
    assert.equal((await h.sql('select count(*)::int as n from cloud_room_moves where room_id = $1', [old]))[0].n, 0);
  });

  it('"delete everything I made" removes the rooms I host and takes my seat out of other rooms', async () => {
    const mine = await room('chess', 2, p5);
    const theirs = await room('chess', 2, host);
    await h.rpc(p5, 'join_room', { p_code: theirs, p_name: 'Five' });
    await h.rpc(p5, 'delete_my_cloud_data');
    assert.equal((await h.sql('select count(*)::int as n from cloud_rooms where id = $1', [mine]))[0].n, 0);
    assert.deepEqual((await h.rpc(host, 'get_room', { p_code: theirs })).players, [{ seat: 0, name: 'Host' }]);
  });

  it('the tables cannot be opened directly', async () => {
    for (const t of ['cloud_rooms', 'cloud_room_players', 'cloud_room_moves']) {
      await assert.rejects(h.sqlAs(p2, `select * from ${t}`), /permission denied/, t);
      await assert.rejects(h.sqlAs(null, `select * from ${t}`), /permission denied/, t);
    }
  });
});
