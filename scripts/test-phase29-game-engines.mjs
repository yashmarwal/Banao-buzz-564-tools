/**
 * Phase 29: the rules of the four games, as pure code that every browser runs on the same log. The most important
 * property is that an entry that is illegal, out of turn, or from the wrong seat changes nothing, for everyone.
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
let seq = 0;
const entry = (seat, kind, payload = {}) => ({ seq: ++seq, seat, kind, payload });
const play = (engine, players, entries) => {
  seq = 0;
  const s = new GameSession(engine, players);
  s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }, ...entries.map(([seat, kind, payload]) => entry(seat, kind, payload))]);
  return s;
};

// ------------------------------------------------------------------------------------------------------ session
describe('Phase 29 — the session that every browser runs', () => {
  const { tictactoe } = games('tictactoe');

  it('applies new entries in order, remembers where it got to, and skips what it has already seen', () => {
    const s = new GameSession(tictactoe, 2);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }, { seq: 1, seat: 0, kind: 'move', payload: { cell: 4 } }]);
    assert.equal(s.lastSeq, 1);
    s.ingest([{ seq: 1, seat: 0, kind: 'move', payload: { cell: 4 } }, { seq: 2, seat: 1, kind: 'move', payload: { cell: 0 } }]);
    assert.equal(s.lastSeq, 2);
    assert.equal(s.state.board[0], 1);
    assert.deepEqual(s.ignored, []);
  });

  it('puts entries in order even if they arrive jumbled, and refuses to jump over a gap', () => {
    const s = new GameSession(tictactoe, 2);
    s.ingest([{ seq: 2, seat: 1, kind: 'move', payload: { cell: 0 } }, { seq: 1, seat: 0, kind: 'move', payload: { cell: 4 } }, { seq: 0, seat: null, kind: 'start', payload: {} }]);
    assert.equal(s.lastSeq, 2);
    const gap = new GameSession(tictactoe, 2);
    gap.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }, { seq: 2, seat: 0, kind: 'move', payload: { cell: 4 } }]);
    assert.equal(gap.lastSeq, 0, 'waits for entry 1 before using entry 2');
    gap.ingest([{ seq: 1, seat: 1, kind: 'move', payload: { cell: 3 } }]);
    assert.equal(gap.lastSeq, 2);
  });

  it('two browsers fed the same log in different batches end in exactly the same position', () => {
    const log = [[0, 'move', { cell: 0 }], [1, 'move', { cell: 4 }], [0, 'move', { cell: 1 }], [1, 'move', { cell: 8 }], [0, 'move', { cell: 2 }]];
    const a = play(tictactoe, 2, log);
    seq = 0;
    const b = new GameSession(tictactoe, 2);
    const all = [{ seq: 0, seat: null, kind: 'start', payload: {} }, ...log.map(([seat, kind, payload]) => ({ seq: ++seq, seat, kind, payload }))];
    for (const e of all) b.ingest([e]);
    assert.deepEqual(a.state, b.state);
  });

  it('records entries that were ignored, so the screen can say so', () => {
    const s = play(tictactoe, 2, [[1, 'move', { cell: 0 }]]); // seat 1 moving first
    assert.deepEqual(s.ignored, [1]);
    assert.equal(s.state.board[0], null);
  });
});

// ------------------------------------------------------------------------------------------------------ tic-tac-toe
describe('Phase 29 — tic-tac-toe', () => {
  const { tictactoe, WIN_LINES } = games('tictactoe');

  it('X (seat 0) goes first and the turns alternate', () => {
    const s = play(tictactoe, 2, [[0, 'move', { cell: 4 }], [1, 'move', { cell: 0 }]]);
    assert.equal(s.state.board[4], 0);
    assert.equal(s.state.board[0], 1);
    assert.equal(tictactoe.turn(s.state), 0);
  });

  it('ignores a move out of turn, onto a taken square, off the board, or with nonsense', () => {
    const s = play(tictactoe, 2, [
      [1, 'move', { cell: 0 }], [0, 'move', { cell: 4 }], [0, 'move', { cell: 5 }], [1, 'move', { cell: 4 }],
      [1, 'move', { cell: 9 }], [1, 'move', { cell: -1 }], [1, 'move', { cell: 1.5 }], [1, 'move', { cell: '2' }], [1, 'move', {}], [1, 'move', { cell: 0 }]
    ]);
    assert.deepEqual(s.ignored, [1, 3, 4, 5, 6, 7, 8, 9]); // only entries 2 and 10 were fine
    assert.equal(s.state.board[4], 0);
    assert.equal(s.state.board[0], 1);
  });

  it('finds all eight winning lines', () => {
    assert.equal(WIN_LINES.length, 8);
    for (const line of WIN_LINES) {
      const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c)).slice(0, 2);
      const s = play(tictactoe, 2, [[0, 'move', { cell: line[0] }], [1, 'move', { cell: others[0] }], [0, 'move', { cell: line[1] }], [1, 'move', { cell: others[1] }], [0, 'move', { cell: line[2] }]]);
      assert.deepEqual(tictactoe.outcome(s.state), { done: true, winner: 0, draw: false, reason: 'three in a row' }, line.join());
    }
  });

  it('calls a full board with no line a draw, and takes nothing after the end', () => {
    // X O X / X O O / O X X  -> draw
    const order = [0, 1, 2, 4, 3, 5, 7, 6, 8];
    const s = play(tictactoe, 2, order.map((cell, i) => [i % 2, 'move', { cell }]).concat([[0, 'move', { cell: 0 }]]));
    assert.deepEqual(tictactoe.outcome(s.state), { done: true, winner: null, draw: true, reason: 'board full' });
    assert.deepEqual(s.ignored, [10]);
  });

  it('a win on the very last square is a win, not a draw', () => {
    // X O X / O X O / O X X: X completes the diagonal 0-4-8 on the ninth move
    const order = [0, 1, 2, 3, 4, 5, 7, 6, 8];
    const s = play(tictactoe, 2, order.map((cell, i) => [i % 2, 'move', { cell }]));
    assert.equal(tictactoe.outcome(s.state).winner, 0);
    assert.equal(tictactoe.outcome(s.state).draw, false);
  });

  it('resigning gives the game to the other player, from either seat, even out of turn', () => {
    assert.equal(tictactoe.outcome(play(tictactoe, 2, [[0, 'move', { cell: 0 }], [0, 'resign']]).state).winner, 1);
    assert.equal(tictactoe.outcome(play(tictactoe, 2, [[1, 'resign']]).state).winner, 0);
    assert.equal(tictactoe.outcome(play(tictactoe, 2, [[0, 'resign'], [1, 'resign']]).state).winner, 1, 'the first result stands');
  });

  it('ignores kinds that tic-tac-toe does not use', () => {
    const s = play(tictactoe, 2, [[0, 'roll', { v: 3 }], [0, 'offer_draw'], [0, 'accept_draw'], [0, 'end', {}]]);
    assert.deepEqual(s.ignored, [1, 2, 3, 4]);
  });
});

// ------------------------------------------------------------------------------------------------------ snakes & ladders
describe('Phase 29 — snakes & ladders', () => {
  const { snakes, SNAKES, LADDERS, cellCenter } = games('snakes');
  const roll = (seat, v) => [seat, 'roll', { v }];

  it('the board is sane: every jump goes the right way, none starts on 1 or 100, none shares a square', () => {
    for (const [from, to] of Object.entries(SNAKES)) assert.ok(Number(from) > to, `snake ${from}->${to}`);
    for (const [from, to] of Object.entries(LADDERS)) assert.ok(Number(from) < to, `ladder ${from}->${to}`);
    const starts = [...Object.keys(SNAKES), ...Object.keys(LADDERS)].map(Number);
    assert.equal(new Set(starts).size, starts.length);
    const ends = [...Object.values(SNAKES), ...Object.values(LADDERS)];
    for (const c of [...starts, ...ends]) assert.ok(c > 1 && c <= 100, `bad square ${c}`);
    assert.ok(!starts.includes(100) && !starts.includes(1));
    assert.ok(starts.every((from) => !ends.includes(from)), 'no jump lands on the start of another');
  });

  it('numbers the squares in the zig-zag way, 1 bottom left and 100 top left', () => {
    assert.deepEqual(cellCenter(1), { col: 0, row: 9 });
    assert.deepEqual(cellCenter(10), { col: 9, row: 9 });
    assert.deepEqual(cellCenter(11), { col: 9, row: 8 });
    assert.deepEqual(cellCenter(20), { col: 0, row: 8 });
    assert.deepEqual(cellCenter(100), { col: 0, row: 0 });
  });

  it('players start off the board, take turns, and move by what the database rolled', () => {
    const s = play(snakes, 2, [roll(0, 3), roll(1, 5)]);
    assert.deepEqual(s.state.pos, [3, 5]);
    assert.equal(snakes.turn(s.state), 0);
  });

  it('a ladder lifts you and a snake drops you', () => {
    const lift = play(snakes, 2, [roll(0, 3), roll(1, 1), roll(0, 1)]); // 3 -> 4 is the ladder 4 -> 14
    assert.equal(lift.state.pos[0], 14);
    const drop = play(snakes, 2, [roll(0, 6), roll(1, 1), roll(0, 6), roll(1, 1), roll(0, 4)]);
    // 6, then 12, then 16 is a snake to 6
    assert.equal(drop.state.pos[0], 6);
  });

  it('you must land exactly on 100: a roll that would go past it leaves you where you are', () => {
    const s = new GameSession(snakes, 2);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    s.state.pos[0] = 98;
    s.ingest([{ seq: 1, seat: 0, kind: 'roll', payload: { v: 5 } }]);
    assert.equal(s.state.pos[0], 98);
    assert.equal(snakes.turn(s.state), 1);
    s.ingest([{ seq: 2, seat: 1, kind: 'roll', payload: { v: 1 } }, { seq: 3, seat: 0, kind: 'roll', payload: { v: 2 } }]);
    assert.deepEqual(snakes.outcome(s.state), { done: true, winner: 0, draw: false, reason: 'reached 100' });
  });

  it('ignores a roll from the wrong seat, an impossible number, or a roll after the game is over', () => {
    const s = play(snakes, 2, [roll(1, 3), roll(0, 7), roll(0, 0), roll(0, 2.5), [0, 'roll', {}], [0, 'move', { cell: 5 }], roll(0, 2)]);
    assert.deepEqual(s.ignored, [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(s.state.pos, [2, 0]);
  });

  it('works for three and four players, and skips someone who has resigned', () => {
    const s = play(snakes, 3, [roll(0, 2), roll(1, 2), [2, 'resign'], roll(0, 2)]);
    assert.equal(snakes.turn(s.state), 1, 'after seat 0 comes seat 1, and seat 2 is out');
    assert.deepEqual(s.state.out, [false, false, true]);
    const four = play(snakes, 4, [roll(0, 1), roll(1, 1), roll(2, 1), roll(3, 1)]);
    assert.equal(snakes.turn(four.state), 0);
  });

  it('when everyone else resigns, the last player wins', () => {
    const s = play(snakes, 3, [[1, 'resign'], [2, 'resign']]);
    assert.deepEqual(snakes.outcome(s.state), { done: true, winner: 0, draw: false, reason: 'everyone else resigned' });
    assert.equal(play(snakes, 2, [[0, 'resign']]).state.winner, 1);
  });

  it('resigning on your own turn passes the turn on', () => {
    const s = play(snakes, 3, [[0, 'resign']]);
    assert.equal(snakes.turn(s.state), 1);
  });
});

// ------------------------------------------------------------------------------------------------------ ludo
describe('Phase 29 — ludo', () => {
  const { ludo, cellOf, isSafeCell, colourOf } = games('ludo');
  const roll = (seat, v) => [seat, 'roll', { v }];
  const move = (seat, token) => [seat, 'move', { token }];
  /** A game already in progress with chosen token positions. */
  const setup = (players, tokens, over = {}) => {
    const s = new GameSession(ludo, players);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    tokens.forEach((t, seat) => { if (t) s.state.tokens[seat] = [...t]; });
    Object.assign(s.state, over);
    seq = s.lastSeq;
    return s;
  };
  const send = (s, seat, kind, payload = {}) => s.ingest([{ seq: s.lastSeq + 1, seat, kind, payload }]);

  it('two players sit opposite each other; three and four use their own corners', () => {
    assert.deepEqual([0, 1].map((seat) => colourOf(2, seat)), [0, 2]);
    assert.deepEqual([0, 1, 2].map((seat) => colourOf(3, seat)), [0, 1, 2]);
    assert.deepEqual([0, 1, 2, 3].map((seat) => colourOf(4, seat)), [0, 1, 2, 3]);
  });

  it('maps a token\'s progress onto the shared 52-square track, and has none for the home column', () => {
    assert.equal(cellOf(0, 0), 0);
    assert.equal(cellOf(1, 0), 13);
    assert.equal(cellOf(2, 0), 26);
    assert.equal(cellOf(3, 0), 39);
    assert.equal(cellOf(1, 39), 0, 'colour 1 wraps round the track');
    assert.equal(cellOf(0, 50), 50);
    assert.equal(cellOf(0, 51), null);
    assert.equal(cellOf(0, 56), null);
    assert.equal(cellOf(0, -1), null);
  });

  it('the start squares and the star squares are safe, and nothing else', () => {
    const safe = Array.from({ length: 52 }, (_, i) => i).filter(isSafeCell);
    assert.deepEqual(safe, [0, 8, 13, 21, 26, 34, 39, 47]);
  });

  it('a token leaves the yard only on a six, and a roll with no use passes the turn', () => {
    const s = new GameSession(ludo, 2);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    send(s, 0, 'roll', { v: 4 });
    assert.deepEqual(s.state.tokens[0], [-1, -1, -1, -1]);
    assert.equal(ludo.turn(s.state), 1);
    send(s, 1, 'roll', { v: 6 }); // all four could leave: the player must choose
    assert.equal(s.state.phase, 'move');
    send(s, 1, 'move', { token: 2 });
    assert.deepEqual(s.state.tokens[1], [-1, -1, 0, -1]);
  });

  it('a six gives another roll, and three sixes in a row lose the turn', () => {
    const s = setup(2, [[0, 5, -1, -1]]);
    send(s, 0, 'roll', { v: 6 });
    send(s, 0, 'move', { token: 1 });
    assert.equal(ludo.turn(s.state), 0, 'six: roll again');
    assert.equal(s.state.sixes, 1);
    send(s, 0, 'roll', { v: 6 });
    send(s, 0, 'move', { token: 1 });
    send(s, 0, 'roll', { v: 6 });
    assert.equal(ludo.turn(s.state), 1, 'the third six passes the turn without a move');
    assert.equal(s.state.tokens[0][1], 17, 'the third six was not played');
  });

  it('when only one token can move it moves by itself', () => {
    const s = setup(2, [[10, -1, -1, -1]]);
    send(s, 0, 'roll', { v: 3 });
    assert.equal(s.state.tokens[0][0], 13);
    assert.equal(ludo.turn(s.state), 1);
  });

  it('with a choice, waits for the move, ignores anything but a legal token from that player, then moves it', () => {
    const s = setup(2, [[10, 20, -1, -1]]);
    send(s, 0, 'roll', { v: 3 });
    assert.equal(s.state.phase, 'move');
    send(s, 1, 'move', { token: 0 });           // wrong seat
    send(s, 0, 'move', { token: 2 });           // that token is still in the yard: a 3 cannot bring it out
    send(s, 0, 'move', { token: 9 });           // there is no such token
    send(s, 0, 'move', {});
    send(s, 0, 'roll', { v: 2 });               // rolling again before moving
    assert.deepEqual(s.ignored, [2, 3, 4, 5, 6]);
    send(s, 0, 'move', { token: 1 });
    assert.deepEqual(s.state.tokens[0], [10, 23, -1, -1]);
    assert.equal(ludo.turn(s.state), 1);
  });

  it('landing on an opponent sends them back to the yard', () => {
    // seat 0 (colour 0) token at 10 -> cell 10; seat 1 (colour 2) token progress 36 is cell (26+36)%52 = 10
    const s = setup(2, [[7, -1, -1, -1], [36, -1, -1, -1]]);
    send(s, 0, 'roll', { v: 3 });
    assert.equal(s.state.tokens[0][0], 10);
    assert.deepEqual(s.state.tokens[1], [-1, -1, -1, -1]);
    assert.equal(s.state.last.captured, 1);
  });

  it('does not capture on a safe square, and tokens may share it', () => {
    // cell 8 is a star square. seat 1 progress 34 is cell (26+34)%52 = 8
    const s = setup(2, [[5, -1, -1, -1], [34, -1, -1, -1]]);
    send(s, 0, 'roll', { v: 3 });
    assert.equal(s.state.tokens[0][0], 8);
    assert.equal(s.state.tokens[1][0], 34, 'the opponent stays');
    assert.equal(s.state.last.captured, 0);
  });

  it('a token in its home column cannot be captured, and needs an exact roll to finish', () => {
    const s = setup(2, [[53, -1, -1, -1]]);
    send(s, 0, 'roll', { v: 5 });               // 53 + 5 = 58 > 56: no legal move
    assert.equal(s.state.tokens[0][0], 53);
    assert.equal(ludo.turn(s.state), 1);
    send(s, 1, 'roll', { v: 2 });
    send(s, 0, 'roll', { v: 3 });               // 53 + 3 = 56: home
    assert.equal(s.state.tokens[0][0], 56);
  });

  it('bringing all four tokens home wins', () => {
    const s = setup(2, [[56, 56, 56, 55]]);
    send(s, 0, 'roll', { v: 1 });
    assert.deepEqual(ludo.outcome(s.state), { done: true, winner: 0, draw: false, reason: 'all four tokens home' });
    send(s, 1, 'roll', { v: 6 });
    assert.equal(s.ignored.length, 1, 'nothing is played after the game ends');
  });

  it('works for three and four players, and a resigned player is skipped', () => {
    const s = setup(3, []);
    send(s, 1, 'resign');
    send(s, 0, 'roll', { v: 2 });
    assert.equal(ludo.turn(s.state), 2, 'seat 1 is out');
    send(s, 2, 'roll', { v: 2 });
    assert.equal(ludo.turn(s.state), 0);
  });

  it('the last player left wins when the others resign', () => {
    const s = play(ludo, 3, [[0, 'resign'], [2, 'resign']]);
    assert.equal(ludo.outcome(s.state).winner, 1);
  });

  it('a token moves exactly the number rolled, round the whole track, into the home column', () => {
    // colour 0: from progress 0 to 56 is 56 squares: 51 on the track, 5 in the column
    const s = setup(2, [[50, -1, -1, -1]]);
    send(s, 0, 'roll', { v: 4 });
    assert.equal(s.state.tokens[0][0], 54);
    assert.equal(cellOf(0, 54), null);
  });
});

// ------------------------------------------------------------------------------------------------------ chess
describe('Phase 29 — chess', () => {
  const { chess } = games('chess');
  const m = (seat, from, to, promotion) => [seat, 'move', promotion ? { from, to, promotion } : { from, to }];

  it('white is seat 0 and moves first; the turns alternate', () => {
    const s = play(chess, 2, [m(0, 'e2', 'e4'), m(1, 'e7', 'e5')]);
    assert.equal(chess.turn(s.state), 0);
    assert.deepEqual(s.ignored, []);
    assert.match(s.state.fen, /^rnbqkbnr\/pppp1ppp\/8\/4p3\/4P3\/8\/PPPP1PPP\/RNBQKBNR w KQkq (e6|-) 0 2$/);
  });

  it('ignores a move from the wrong seat, an illegal move, and nonsense', () => {
    const s = play(chess, 2, [m(1, 'e7', 'e5'), m(0, 'e2', 'e5'), m(0, 'e1', 'e2'), [0, 'move', {}], [0, 'move', { from: 'z9', to: 'a1' }], [0, 'move', { from: 5, to: 6 }], m(0, 'e2', 'e4')]);
    assert.deepEqual(s.ignored, [1, 2, 3, 4, 5, 6]);
    assert.equal(chess.turn(s.state), 1);
  });

  it('plays castling, en passant and promotion', () => {
    const castle = play(chess, 2, [m(0, 'g1', 'f3'), m(1, 'g8', 'f6'), m(0, 'g2', 'g3'), m(1, 'g7', 'g6'), m(0, 'f1', 'g2'), m(1, 'f8', 'g7'), m(0, 'e1', 'g1')]);
    assert.deepEqual(castle.ignored, []);
    assert.match(castle.state.fen, /RNBQ1RK1/);
    const ep = play(chess, 2, [m(0, 'e2', 'e4'), m(1, 'a7', 'a6'), m(0, 'e4', 'e5'), m(1, 'd7', 'd5'), m(0, 'e5', 'd6')]);
    assert.deepEqual(ep.ignored, []);
    assert.equal(ep.state.captured[0].includes('p'), true);
  });

  it('a pawn reaching the last rank must say what it becomes, and then does', () => {
    const s = new GameSession(chess, 2);
    s.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    s.state = chess.fromFen('8/P7/8/8/8/8/k6K/8 w - - 0 1');
    s.ingest([{ seq: 1, seat: 0, kind: 'move', payload: { from: 'a7', to: 'a8' } }]);
    assert.deepEqual(s.ignored, [1], 'no piece chosen: not a move yet');
    s.ingest([{ seq: 2, seat: 0, kind: 'move', payload: { from: 'a7', to: 'a8', promotion: 'x' } }]);
    assert.deepEqual(s.ignored, [1, 2]);
    s.ingest([{ seq: 3, seat: 0, kind: 'move', payload: { from: 'a7', to: 'a8', promotion: 'q' } }]);
    assert.match(s.state.fen, /^Q7\//);
  });

  it('ends on checkmate: the fool\'s mate', () => {
    const s = play(chess, 2, [m(0, 'f2', 'f3'), m(1, 'e7', 'e5'), m(0, 'g2', 'g4'), m(1, 'd8', 'h4')]);
    assert.deepEqual(chess.outcome(s.state), { done: true, winner: 1, draw: false, reason: 'checkmate' });
    const after = play(chess, 2, [m(0, 'f2', 'f3'), m(1, 'e7', 'e5'), m(0, 'g2', 'g4'), m(1, 'd8', 'h4'), m(0, 'a2', 'a3')]);
    assert.deepEqual(after.ignored, [5], 'nothing after the end');
  });

  it('knows a check when it sees one', () => {
    const s = play(chess, 2, [m(0, 'e2', 'e4'), m(1, 'f7', 'f6'), m(0, 'd1', 'h5')]);
    assert.equal(s.state.check, true);
  });

  it('ends in a draw on stalemate, and on too little material', () => {
    const stale = new GameSession(chess, 2);
    stale.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    stale.state = chess.fromFen('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1');
    stale.ingest([{ seq: 1, seat: 0, kind: 'move', payload: { from: 'g6', to: 'g5' } }]);
    assert.deepEqual(chess.outcome(stale.state), { done: true, winner: null, draw: true, reason: 'stalemate' });
    const bare = new GameSession(chess, 2);
    bare.ingest([{ seq: 0, seat: null, kind: 'start', payload: {} }]);
    bare.state = chess.fromFen('8/8/8/8/8/3k4/8/K1n5 w - - 0 1');
    bare.ingest([{ seq: 1, seat: 0, kind: 'move', payload: { from: 'a1', to: 'b1' } }]);
    assert.equal(chess.outcome(bare.state).draw, true);
    assert.match(chess.outcome(bare.state).reason, /material/);
  });

  it('ends in a draw when the same position comes up three times', () => {
    const shuffle = [m(0, 'g1', 'f3'), m(1, 'g8', 'f6'), m(0, 'f3', 'g1'), m(1, 'f6', 'g8')];
    const s = play(chess, 2, [...shuffle, ...shuffle.slice(0, 2)]); // the start position has come up twice, not three times
    assert.equal(chess.outcome(s.state).done, false);
    const end = play(chess, 2, [...shuffle, ...shuffle]);
    assert.deepEqual(chess.outcome(end.state), { done: true, winner: null, draw: true, reason: 'the same position three times' });
  });

  it('resign gives the game to the other side, from either seat, even out of turn', () => {
    assert.equal(chess.outcome(play(chess, 2, [[0, 'resign']]).state).winner, 1);
    assert.equal(chess.outcome(play(chess, 2, [[1, 'resign']]).state).winner, 0);
  });

  it('a draw offer needs the other player to accept; moving on declines it; you cannot accept your own', () => {
    const accepted = play(chess, 2, [m(0, 'e2', 'e4'), [0, 'offer_draw'], [1, 'accept_draw']]);
    assert.deepEqual(chess.outcome(accepted.state), { done: true, winner: null, draw: true, reason: 'agreed draw' });
    const own = play(chess, 2, [[0, 'offer_draw'], [0, 'accept_draw']]);
    assert.deepEqual(own.ignored, [2]);
    assert.equal(chess.outcome(own.state).done, false);
    const declined = play(chess, 2, [[0, 'offer_draw'], m(0, 'e2', 'e4'), m(1, 'e7', 'e5'), [1, 'accept_draw']]);
    assert.deepEqual(declined.ignored, [4], 'once the game moves on, the old offer is gone');
    const nothing = play(chess, 2, [[1, 'accept_draw']]);
    assert.deepEqual(nothing.ignored, [1], 'nothing to accept');
  });

  it('shows what has been taken, the last move, and the moves so far', () => {
    const s = play(chess, 2, [m(0, 'e2', 'e4'), m(1, 'd7', 'd5'), m(0, 'e4', 'd5')]);
    assert.deepEqual(s.state.lastMove, { from: 'e4', to: 'd5' });
    assert.deepEqual(s.state.history, ['e4', 'd5', 'exd5']);
    assert.deepEqual(s.state.captured, [['p'], []]);
  });

  it('lists the legal moves for a square, for the board to show dots', () => {
    const s = play(chess, 2, []);
    assert.deepEqual(chess.legalTargets(s.state, 'e2').sort(), ['e3', 'e4']);
    assert.deepEqual(chess.legalTargets(s.state, 'g1').sort(), ['f3', 'h3']);
    assert.deepEqual(chess.legalTargets(s.state, 'e7'), [], 'not your piece to move yet');
    assert.deepEqual(chess.legalTargets(s.state, 'zz'), []);
  });
});
