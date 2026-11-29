/**
 * Phase 48: sound and buzz in the game rooms. Which sounds a batch of new moves makes, for which player; when a turn
 * has come to you; and the on/off setting kept on the device. (The sounds themselves are heard in a browser, so the
 * audio code here only has to be safe to call: it must never break a game.)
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
const feedback = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/feedback.ts'));
const { cuesFor, turnCameToMe, playCue, feedbackOn, setFeedbackOn, vibrateTurn } = feedback;

const roll = { kind: 'roll', seat: 0 };
const move = { kind: 'move', seat: 0 };

describe('Phase 48 — which sounds a batch of moves makes', () => {
  it('a roll rattles the dice; a placed piece ticks', () => {
    assert.deepEqual(cuesFor('tictactoe', [move], null, null, 1), ['place']);
    assert.deepEqual(cuesFor('ludo', [roll], null, null, 0), ['roll']);
  });

  it('a ludo capture on the latest move is a capture, not a tick', () => {
    assert.deepEqual(cuesFor('ludo', [move], { captured: 1 }, null, 0), ['capture']);
    assert.deepEqual(cuesFor('ludo', [move], { captured: 0 }, null, 0), ['place']);
  });

  it('a snake slides and a ladder climbs, on the roll that landed on it', () => {
    assert.deepEqual(cuesFor('snakes', [roll], { jump: 'snake' }, null, 0), ['roll', 'slide']);
    assert.deepEqual(cuesFor('snakes', [roll], { jump: 'ladder' }, null, 0), ['roll', 'climb']);
    assert.deepEqual(cuesFor('snakes', [roll], { jump: null }, null, 0), ['roll']);
  });

  it('a jump only sounds for the latest of a batch, not for every roll in it', () => {
    assert.deepEqual(cuesFor('snakes', [roll, roll], { jump: 'snake' }, null, 0), ['roll', 'roll', 'slide']);
  });

  it('the end of the game: a win for the winner, a soft note for everyone else, the same for a draw', () => {
    assert.deepEqual(cuesFor('chess', [move], null, { winner: 0, draw: false }, 0), ['place', 'win']);
    assert.deepEqual(cuesFor('chess', [move], null, { winner: 1, draw: false }, 0), ['place', 'end']);
    assert.deepEqual(cuesFor('chess', [], null, { winner: null, draw: true }, 0), ['end']);
  });

  it('a batch with nothing new in it makes no sound', () => {
    assert.deepEqual(cuesFor('ludo', [], null, null, 0), []);
  });
});

describe('Phase 48 — the turn buzz', () => {
  it('comes when the turn moves to you in a game still going', () => {
    assert.equal(turnCameToMe(0, 1, 1, false), true);
    assert.equal(turnCameToMe(null, 1, 1, false), true);
  });

  it('does not come again while it stays with you, nor when it goes to someone else', () => {
    assert.equal(turnCameToMe(1, 1, 1, false), false);
    assert.equal(turnCameToMe(1, 0, 1, false), false);
  });

  it('does not come once the game is over', () => {
    assert.equal(turnCameToMe(0, 1, 1, true), false);
  });
});

describe('Phase 48 — the on/off setting stays on this device', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  it('is on by default, and the player can turn it off and back on', () => {
    store.clear();
    assert.equal(feedbackOn(), true);
    setFeedbackOn(false);
    assert.equal(feedbackOn(), false);
    setFeedbackOn(true);
    assert.equal(feedbackOn(), true);
  });

  it('never breaks a game when sound or vibration is not there at all', () => {
    store.clear();
    assert.doesNotThrow(() => playCue('win'));
    assert.doesNotThrow(() => vibrateTurn());
    setFeedbackOn(false);
    assert.doesNotThrow(() => playCue('turn'));
  });

  it('still works when the browser refuses storage', () => {
    globalThis.localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    assert.equal(feedbackOn(), true);
    assert.doesNotThrow(() => setFeedbackOn(false));
  });
});
