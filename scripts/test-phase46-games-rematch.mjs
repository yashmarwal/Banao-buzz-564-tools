/**
 * Phase 46: snakes & ladders boards (six of them, picked by the game's seed), and playing again in the same room.
 * A rematch is a new `start` entry in the same log: every browser must start the new game from an empty board, and
 * two browsers that see the same log must end up in the same place.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const { LAYOUTS, layoutFor } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/snakes-layouts.ts'));
const { snakes } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/snakes.ts'));
const { tictactoe } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/tictactoe.ts'));
const { GameSession } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/session.ts'));
const { ENGINES } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/registry.ts'));

const start = (seq, seed) => ({ seq, seat: null, kind: 'start', payload: { seed } });
const move = (seq, seat, cell) => ({ seq, seat, kind: 'move', payload: { cell } });
const roll = (seq, seat, v) => ({ seq, seat, kind: 'roll', payload: { v } });

describe('Phase 46 — the six snakes & ladders boards', () => {
  it('has six boards, each with a name', () => {
    assert.equal(LAYOUTS.length, 6);
    assert.equal(new Set(LAYOUTS.map((l) => l.name)).size, 6);
  });

  for (const layout of LAYOUTS) {
    it(`${layout.name}: snakes fall, ladders climb, no square is used twice, and no jump lands on another jump`, () => {
      const snakeList = Object.entries(layout.snakes).map(([h, t]) => [Number(h), t]);
      const ladderList = Object.entries(layout.ladders).map(([f, t]) => [Number(f), t]);
      assert.ok(snakeList.length >= 5 && snakeList.length <= 10, `${snakeList.length} snakes`);
      assert.ok(ladderList.length >= 5 && ladderList.length <= 10, `${ladderList.length} ladders`);
      for (const [h, t] of snakeList) assert.ok(h > t && t >= 2 && h <= 99, `snake ${h} -> ${t}`);
      for (const [f, t] of ladderList) assert.ok(t > f && f >= 2 && t <= 100, `ladder ${f} -> ${t}`);
      const starts = [...snakeList.map(([h]) => h), ...ladderList.map(([f]) => f)];
      const ends = [...snakeList.map(([, t]) => t), ...ladderList.map(([, t]) => t)];
      assert.equal(new Set(starts).size, starts.length, 'a square starts two jumps');
      for (const e of ends) assert.ok(!starts.includes(e), `square ${e} is where a jump lands and where another starts`);
    });
  }

  it('picks a board from the seed: the same seed always gives the same board, and every board is reachable', () => {
    assert.equal(layoutFor(123456).name, layoutFor(123456).name);
    const seen = new Set();
    for (let seed = 0; seed < 600; seed++) seen.add(layoutFor(seed * 7919).name);
    assert.equal(seen.size, 6);
  });

  it('handles odd seeds without breaking: negative, huge, or not a whole number all give a board', () => {
    for (const seed of [-1, -999, 2 ** 60, 0.5, NaN]) assert.ok(LAYOUTS.includes(layoutFor(seed)), String(seed));
  });

  it('the game uses the board its seed picked: a roll of 2 from the start climbs the Long Slides ladder at 2 (seed 1)', () => {
    const s = new GameSession(snakes, 2);
    s.ingest([start(0, 1), roll(1, 0, 2)]); // seed 1 picks index 1, Long Slides
    assert.equal(s.state.layout.name, 'Long Slides');
    assert.equal(s.state.pos[0], 23);
  });

  it('the game uses the Classic board for seed 0: a roll of 4 climbs the ladder at 4 to 14', () => {
    const s = new GameSession(snakes, 2);
    s.ingest([start(0, 0), roll(1, 0, 4)]);
    assert.equal(s.state.layout.name, 'Classic');
    assert.equal(s.state.pos[0], 14);
  });
});

describe('Phase 46 — playing again in the same room', () => {
  it('a rematch starts from an empty board, even though the log before it is kept', () => {
    const s = new GameSession(tictactoe, 2);
    s.ingest([start(0, 0), move(1, 0, 0), move(2, 1, 4), move(3, 0, 1), move(4, 1, 8), move(5, 0, 2), { seq: 6, seat: null, kind: 'end', payload: {} }]);
    assert.equal(tictactoe.outcome(s.state).done, true, 'first game is over');

    s.ingest([start(7, 0), move(8, 0, 0)]);
    assert.equal(s.startSeq, 7);
    assert.equal(s.lastSeq, 8);
    assert.equal(s.state.board[0], 0, 'seat 0 (X) opens the new game on square 0');
    assert.equal(s.state.board.filter((v) => v !== null).length, 1, 'and nothing from the old game is left on the board');
    assert.equal(tictactoe.outcome(s.state).done, false, 'the new game is not over');
    assert.deepEqual(s.ignored, [], 'nothing from the old game is counted against the new one');
  });

  it('a rematch of snakes & ladders can be on a different board from the game before', () => {
    const boards = new Set();
    for (let seed = 0; seed < 60; seed++) {
      const s = new GameSession(snakes, 2);
      s.ingest([start(0, seed * 100003), roll(1, 0, 1)]);
      boards.add(s.state.layout.name);
    }
    assert.ok(boards.size >= 5, `${boards.size} boards seen in 60 games`);
  });

  it('two browsers fed the same log across a rematch, in different batches, end up in exactly the same place', () => {
    const log = [
      start(0, 77), roll(1, 0, 6), roll(2, 1, 3), { seq: 3, seat: 0, kind: 'resign', payload: {} },
      start(4, 991), roll(5, 0, 5), roll(6, 1, 2), roll(7, 0, 4)
    ];
    const a = new GameSession(snakes, 2);
    a.ingest(log);
    const b = new GameSession(snakes, 2);
    for (const e of log) b.ingest([e]);
    const c = new GameSession(snakes, 2);
    c.ingest(log.slice().reverse());
    assert.deepEqual(a.state, b.state);
    assert.deepEqual(a.state, c.state);
    assert.equal(a.startSeq, 4);
    assert.equal(a.state.layout.name, layoutFor(991).name);
  });

  it('the engine registry gives every game a start that accepts a seed', () => {
    for (const id of Object.keys(ENGINES)) {
      const e = ENGINES[id];
      const state = e.init(2, 5);
      assert.ok(state, id);
    }
  });
});
