/**
 * Phase 51: leaving in the middle of a game. The game carries on with the people still there; the leaver's pieces come
 * off the board; a two-player game ends for the other player; and a leave is only ever counted once.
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
const { GameSession } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/session.ts'));
const { snakes } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/snakes.ts'));
const { ludo } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/ludo.ts'));
const { tictactoe } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/tictactoe.ts'));
const { chess } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/chess.ts'));

let seq = 0;
const start = (seed = 0) => ({ seq: seq++, seat: null, kind: 'start', payload: { seed } });
const roll = (seat, v) => ({ seq: seq++, seat, kind: 'roll', payload: { v } });
const leave = (seat) => ({ seq: seq++, seat, kind: 'leave', payload: {} });
const move = (seat, cell) => ({ seq: seq++, seat, kind: 'move', payload: { cell } });
const run = (engine, players, entries) => {
  seq = 0;
  const s = new GameSession(engine, players);
  s.ingest([start(7), ...entries]);
  return s;
};

describe('Phase 51 — snakes & ladders with four players, one leaves in the middle', () => {
  it('the game carries on with the three who are left; the leaver is marked gone and passes their turn', () => {
    // seat 0 rolls, seat 1 rolls, seat 2 leaves (it is their turn), seat 3 rolls: the game goes on
    const s = run(snakes, 4, [roll(0, 3), roll(1, 2), leave(2), roll(3, 4)]);
    assert.equal(s.state.gone[2], true, 'seat 2 is gone');
    assert.equal(s.state.out[2], true, 'and is no longer in the turns');
    assert.equal(snakes.outcome(s.state).done, false, 'three players are still in: not over');
    assert.equal(s.state.turn, 0, 'the turn went on from seat 3 to seat 0');
    assert.equal(s.ignored.length, 0, 'nothing the others did was refused');
  });

  it('when the second-last player leaves, the last one wins', () => {
    const s = run(snakes, 3, [roll(0, 1), leave(1), roll(2, 1), leave(0)]);
    assert.equal(snakes.outcome(s.state).done, true);
    assert.equal(snakes.outcome(s.state).winner, 2);
    assert.equal(snakes.outcome(s.state).reason, 'the others left the game');
  });

  it('a two-player game ends for the other player when one leaves', () => {
    const s = run(snakes, 2, [roll(0, 1), leave(1)]);
    assert.equal(snakes.outcome(s.state).winner, 0);
    assert.equal(s.state.gone[1], true);
  });

  it('a leave is counted once: the same seat leaving again is refused and changes nothing', () => {
    const s = run(snakes, 4, [leave(1), leave(1), roll(0, 2)]);
    assert.equal(s.ignored.length, 1, 'the second leave is refused');
    assert.equal(s.state.gone.filter(Boolean).length, 1);
  });
});

describe('Phase 51 — ludo with three players, one leaves', () => {
  it('the game carries on, the leaver is gone, and the turn passes on when it was theirs', () => {
    const s = run(ludo, 3, [roll(0, 1), leave(1), roll(2, 6)]);
    assert.equal(s.state.gone[1], true);
    assert.equal(ludo.outcome(s.state).done, false);
    assert.equal(s.state.turn, 2, 'seat 2 is to roll after seat 1 left');
  });

  it('the leaver\'s tokens are never moved again, even by a roll that would have moved them', () => {
    const s = run(ludo, 3, [leave(0), roll(1, 6), roll(1, 6)]);
    assert.equal(s.state.tokens[0].every((p) => p === -1), true, 'seat 0 has never left the yard');
    assert.equal(s.state.gone[0], true);
  });
});

describe('Phase 51 — two-player games with the same rule', () => {
  it('tic-tac-toe: when one player leaves, the other wins', () => {
    const s = run(tictactoe, 2, [move(0, 4), leave(1)]);
    assert.equal(tictactoe.outcome(s.state).winner, 0);
    assert.equal(tictactoe.outcome(s.state).reason, 'the other player left the game');
  });

  it('chess: when one player leaves, the other wins', () => {
    const s = run(chess, 2, [{ seq: seq++, seat: 0, kind: 'move', payload: { from: 'e2', to: 'e4' } }, leave(1)]);
    assert.equal(chess.outcome(s.state).winner, 0);
    assert.equal(chess.outcome(s.state).reason, 'the other player left the game');
  });
});
