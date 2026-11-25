/**
 * Phase 31: where things are drawn on the boards. A token that is drawn in the wrong place is a wrong game, so the
 * Ludo board's geometry is checked against the rules: a closed loop of 52 squares, each colour entering its own
 * home column at the right place, and the safe squares where the rules put them.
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
const layout = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/ludo-layout.ts'));
const { cellOf, isSafeCell, colourOf, HOME } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/ludo.ts'));
const { SNAKES, LADDERS, cellCenter } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/games/snakes.ts'));

const key = ([c, r]) => `${c},${r}`;
const touching = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

describe('Phase 31 — the Ludo board', () => {
  const { TRACK_CELLS, HOME_COLUMNS, YARD_SPOTS, tokenPoint } = layout;

  it('has 52 different track squares, all inside the 15 x 15 board, forming one closed loop', () => {
    assert.equal(TRACK_CELLS.length, 52);
    assert.equal(new Set(TRACK_CELLS.map(key)).size, 52);
    for (const [c, r] of TRACK_CELLS) assert.ok(c >= 0 && c <= 14 && r >= 0 && r <= 14);
    // Each step is to a square next door, except the four turns round the inner corners of the cross, which are diagonal
    // (as on a real Ludo board): from the end of one arm's row into the next arm's column.
    const diagonal = [];
    for (let i = 0; i < 52; i++) {
      const a = TRACK_CELLS[i], b = TRACK_CELLS[(i + 1) % 52];
      if (touching(a, b)) continue;
      assert.ok(Math.abs(a[0] - b[0]) === 1 && Math.abs(a[1] - b[1]) === 1, `square ${i} is nowhere near square ${(i + 1) % 52}`);
      diagonal.push(i);
    }
    assert.deepEqual(diagonal, [4, 17, 30, 43], 'the diagonal turns are exactly at the four inner corners');
  });

  it('every track square is on the cross (the middle three rows or columns) and none is in a corner or the centre', () => {
    for (const [c, r] of TRACK_CELLS) {
      const onCross = (c >= 6 && c <= 8) !== (r >= 6 && r <= 8) || (c >= 6 && c <= 8 && r >= 6 && r <= 8 ? false : true);
      assert.ok(onCross);
      assert.ok(!(c >= 6 && c <= 8 && r >= 6 && r <= 8), 'in the centre');
      assert.ok(!((c < 6 || c > 8) && (r < 6 || r > 8)), `in a corner: ${c},${r}`);
    }
  });

  it('each colour starts on its own arm, a quarter of the way round from the last', () => {
    assert.deepEqual(TRACK_CELLS[0], [1, 6]);
    assert.deepEqual(TRACK_CELLS[13], [8, 1]);
    assert.deepEqual(TRACK_CELLS[26], [13, 8]);
    assert.deepEqual(TRACK_CELLS[39], [6, 13]);
  });

  it('a token\'s last square on the track leads straight into its own home column, which runs to the middle', () => {
    for (let colour = 0; colour < 4; colour++) {
      const lastOnTrack = TRACK_CELLS[(13 * colour + 50) % 52]; // progress 50
      const column = HOME_COLUMNS[colour];
      assert.equal(column.length, 5);
      assert.ok(touching(lastOnTrack, column[0]), `colour ${colour}: the track does not lead into the column`);
      for (let i = 0; i < 4; i++) assert.ok(touching(column[i], column[i + 1]));
      const [c, r] = column[4];
      assert.ok(Math.abs(c - 7) + Math.abs(r - 7) === 2, `colour ${colour}: the column does not end beside the centre`);
      for (const cell of column) assert.ok(!TRACK_CELLS.some((t) => key(t) === key(cell)), 'a home column overlaps the track');
    }
    const all = HOME_COLUMNS.flat().map(key);
    assert.equal(new Set(all).size, 20, 'home columns overlap each other');
  });

  it('the squares the rules call safe are the four starts and the four stars, and the board marks exactly those', () => {
    const marked = layout.SAFE_TRACK_INDEXES;
    assert.deepEqual([...marked].sort((a, b) => a - b), Array.from({ length: 52 }, (_, i) => i).filter(isSafeCell));
    assert.deepEqual(marked.map((i) => TRACK_CELLS[i]).slice(0, 2), [[1, 6], [6, 2]]);
  });

  it('gives every token a distinct place: four yard spots per colour, in that colour\'s corner', () => {
    for (let colour = 0; colour < 4; colour++) {
      const spots = YARD_SPOTS[colour];
      assert.equal(spots.length, 4);
      assert.equal(new Set(spots.map(key)).size, 4);
      const left = colour === 0 || colour === 3, top = colour === 0 || colour === 1;
      for (const [x, y] of spots) {
        assert.ok(left ? x < 6 : x > 9, `colour ${colour} yard x`);
        assert.ok(top ? y < 6 : y > 9, `colour ${colour} yard y`);
      }
    }
  });

  it('draws a token where its progress says: yard, track, home column and home', () => {
    const at = (colour, progress, index = 0) => tokenPoint(colour, progress, index);
    assert.deepEqual(at(0, -1, 2), { x: YARD_SPOTS[0][2][0], y: YARD_SPOTS[0][2][1] });
    for (let colour = 0; colour < 4; colour++) {
      for (let p = 0; p <= 50; p++) {
        const cell = TRACK_CELLS[cellOf(colour, p)];
        assert.deepEqual(at(colour, p), { x: cell[0] + 0.5, y: cell[1] + 0.5 }, `colour ${colour} progress ${p}`);
      }
      for (let p = 51; p <= 55; p++) {
        const cell = HOME_COLUMNS[colour][p - 51];
        assert.deepEqual(at(colour, p), { x: cell[0] + 0.5, y: cell[1] + 0.5 });
      }
      const home = at(colour, HOME);
      assert.ok(home.x > 6 && home.x < 9 && home.y > 6 && home.y < 9, 'home is in the middle');
    }
  });

  it('a colour two players apart sits opposite: seats 0 and 1 in a two-player game start on opposite arms', () => {
    const a = TRACK_CELLS[(13 * colourOf(2, 0)) % 52];
    const b = TRACK_CELLS[(13 * colourOf(2, 1)) % 52];
    assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 12 + 2);
  });
});

describe('Phase 31 — the Snakes & Ladders board', () => {
  it('every one of the 100 squares has its own place on the 10 x 10 board, and neighbours are neighbours', () => {
    const places = Array.from({ length: 100 }, (_, i) => cellCenter(i + 1));
    assert.equal(new Set(places.map((p) => `${p.col},${p.row}`)).size, 100);
    for (let n = 1; n < 100; n++) assert.ok(touching([places[n - 1].col, places[n - 1].row], [places[n].col, places[n].row]), `${n} -> ${n + 1}`);
  });

  it('snakes and ladders connect squares that are on the board and not the same square', () => {
    for (const [from, to] of [...Object.entries(SNAKES), ...Object.entries(LADDERS)]) {
      assert.ok(Number(from) >= 1 && Number(from) <= 100 && to >= 1 && to <= 100 && Number(from) !== to);
    }
  });
});
