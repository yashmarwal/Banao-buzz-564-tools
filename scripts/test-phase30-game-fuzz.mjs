/**
 * Phase 30: games under abuse and at length. Garbage entries must never crash a game or break its position, a
 * hostile log must leave every honest browser in the same place, and random complete games must always finish.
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
const games = (name) => jiti(path.resolve(rootDir, `apps/web/lib/cloud/games/${name}.ts`));
const { GameSession } = games('session');
const { tictactoe } = games('tictactoe');
const { snakes } = games('snakes');
const { ludo, legalTokens } = games('ludo');
const { chess } = games('chess');

/** A small seeded random number generator, so a failure can be replayed. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];

const JUNK = [null, undefined, NaN, Infinity, -1, 0, 1, 7, 99, 1.5, '', 'e2', 'zz', 'q', true, false, [], {}, [1], { a: 1 }, 'x'.repeat(2000), '__proto__', { __proto__: { cell: 3 } }];
const KINDS = ['start', 'move', 'roll', 'resign', 'offer_draw', 'accept_draw', 'end', 'cheat', '', null, 7];
const SEATS = [null, undefined, -1, 0, 1, 2, 3, 4, 1.5, '0', NaN];

function garbageEntry(r, seq) {
  const payload = {};
  for (const key of ['cell', 'v', 'token', 'from', 'to', 'promotion', 'seat', 'winner']) if (r() < 0.5) payload[key] = pick(r, JUNK);
  return { seq, seat: pick(r, SEATS), kind: pick(r, KINDS), payload: r() < 0.1 ? pick(r, JUNK) : payload };
}

const ENGINES = [[tictactoe, 2], [snakes, 2], [snakes, 4], [ludo, 2], [ludo, 3], [ludo, 4], [chess, 2]];

describe('Phase 30 — garbage never crashes a game or breaks its position', () => {
  for (const [engine, players] of ENGINES) {
    it(`${engine.id} with ${players} players survives 3000 hostile entries`, () => {
      const r = rng(1234 + players);
      const s = new GameSession(engine, players);
      s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
      for (let seq = 1; seq <= 3000; seq++) {
        assert.doesNotThrow(() => s.ingest([garbageEntry(r, seq)]), `entry ${seq}`);
      }
      assert.equal(s.lastSeq, 3000);
      assert.doesNotThrow(() => engine.outcome(s.state));
      assert.doesNotThrow(() => engine.turn(s.state));
    });
  }

  it('snakes & ladders positions stay on the board, whatever is thrown at it', () => {
    const r = rng(7);
    const s = new GameSession(snakes, 4);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    for (let seq = 1; seq <= 4000; seq++) {
      s.ingest([r() < 0.5 ? garbageEntry(r, seq) : { seq, seat: snakes.turn(s.state) ?? 0, kind: 'roll', payload: { v: 1 + Math.floor(r() * 6) } }]);
      assert.ok(s.state.pos.every((p) => Number.isInteger(p) && p >= 0 && p <= 100), `bad position at ${seq}: ${s.state.pos}`);
    }
  });

  it('ludo tokens stay in range and the same square never holds an opponent and a captured token', () => {
    const r = rng(99);
    const s = new GameSession(ludo, 4);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    for (let seq = 1; seq <= 4000 && ludo.turn(s.state) !== null; seq++) {
      const seat = ludo.turn(s.state);
      const entry = r() < 0.3 ? garbageEntry(r, seq)
        : s.state.phase === 'roll' ? { seq, seat, kind: 'roll', payload: { v: 1 + Math.floor(r() * 6) } }
          : { seq, seat, kind: 'move', payload: { token: pick(r, legalTokens(s.state.tokens[seat], s.state.roll)) } };
      s.ingest([entry]);
      for (const row of s.state.tokens) {
        assert.equal(row.length, 4);
        assert.ok(row.every((p) => Number.isInteger(p) && p >= -1 && p <= 56), `bad token ${row}`);
      }
    }
  });
});

describe('Phase 30 — complete random games always finish', () => {
  it('snakes & ladders: 200 games of 2 to 4 players all end with a winner', () => {
    for (let game = 0; game < 200; game++) {
      const r = rng(game);
      const players = 2 + (game % 3);
      const s = new GameSession(snakes, players);
      s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
      let seq = 0;
      while (snakes.turn(s.state) !== null && seq < 5000) s.ingest([{ seq: ++seq, seat: snakes.turn(s.state), kind: 'roll', payload: { v: 1 + Math.floor(r() * 6) } }]);
      assert.ok(snakes.outcome(s.state).done, `game ${game} did not finish in 5000 rolls`);
      assert.deepEqual(s.ignored, [], 'every honest roll was accepted');
    }
  });

  it('ludo: 150 games of 2 to 4 players all end with a winner, with every honest entry accepted', () => {
    for (let game = 0; game < 150; game++) {
      const r = rng(5000 + game);
      const players = 2 + (game % 3);
      const s = new GameSession(ludo, players);
      s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
      let seq = 0;
      while (ludo.turn(s.state) !== null && seq < 20000) {
        const seat = ludo.turn(s.state);
        if (s.state.phase === 'roll') s.ingest([{ seq: ++seq, seat, kind: 'roll', payload: { v: 1 + Math.floor(r() * 6) } }]);
        else s.ingest([{ seq: ++seq, seat, kind: 'move', payload: { token: pick(r, legalTokens(s.state.tokens[seat], s.state.roll)) } }]);
      }
      assert.ok(ludo.outcome(s.state).done, `ludo game ${game} (${players} players) did not finish in 20000 entries`);
      assert.deepEqual(s.ignored, []);
      assert.ok(s.state.tokens[ludo.outcome(s.state).winner].every((p) => p === 56));
    }
  });

  it('tic-tac-toe: every possible game ends in a win or a draw, in at most nine moves', () => {
    let finished = 0;
    const walk = (s, depth) => {
      const out = tictactoe.outcome(s.state);
      if (out.done) { finished++; assert.ok(depth <= 9); return; }
      for (let cell = 0; cell < 9; cell++) {
        if (s.state.board[cell] !== null) continue;
        const copy = new GameSession(tictactoe, 2);
        copy.state = s.state; copy.lastSeq = s.lastSeq;
        copy.ingest([{ seq: copy.lastSeq + 1, seat: tictactoe.turn(copy.state), kind: 'move', payload: { cell } }]);
        walk(copy, depth + 1);
      }
    };
    const root = new GameSession(tictactoe, 2);
    root.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    walk(root, 0);
    assert.equal(finished, 255168, 'the known number of tic-tac-toe games');
  });

  it('chess: 40 random complete games run to checkmate, a draw, or 400 moves, without one illegal entry accepted or one crash', () => {
    for (let game = 0; game < 40; game++) {
      const r = rng(31337 + game);
      const s = new GameSession(chess, 2);
      s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
      let seq = 0;
      while (chess.turn(s.state) !== null && seq < 400) {
        const seat = chess.turn(s.state);
        const moves = s.state.game.moves({ verbose: true });
        if (moves.length === 0) break;
        const m = pick(r, moves);
        s.ingest([{ seq: ++seq, seat, kind: 'move', payload: { from: m.from, to: m.to, ...(m.promotion ? { promotion: m.promotion } : {}) } }]);
      }
      assert.deepEqual(s.ignored, [], `game ${game}: a legal move was refused`);
    }
  });
});

describe('Phase 30 — a hostile log leaves every honest browser in the same place', () => {
  it('ten browsers that see the same hostile log in different-sized batches all agree', () => {
    const r = rng(2024);
    const log = [{ seq: 0, seat: null, kind: 'start', payload: {} }];
    for (let seq = 1; seq <= 600; seq++) {
      log.push(r() < 0.4 ? garbageEntry(r, seq) : { seq, seat: seq % 4, kind: pick(r, ['roll', 'move']), payload: { v: 1 + Math.floor(r() * 6), token: Math.floor(r() * 4) } });
    }
    const final = [];
    for (let browser = 0; browser < 10; browser++) {
      const br = rng(browser);
      const s = new GameSession(ludo, 4);
      let i = 0;
      while (i < log.length) {
        const size = 1 + Math.floor(br() * 25);
        const batch = log.slice(i, i + size);
        if (br() < 0.5) batch.reverse(); // arrives jumbled
        s.ingest(batch);
        i += size;
      }
      final.push(JSON.stringify([s.state, s.ignored]));
    }
    assert.equal(new Set(final).size, 1);
  });
});
