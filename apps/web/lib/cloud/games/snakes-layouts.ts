/**
 * The boards for snakes & ladders. A game is played on one of these, picked from the seed the database stores on the
 * game's start entry, so every player in the room sees the same board, and each game (and each rematch) gets a
 * different one. Nobody chooses it.
 *
 * Every board is checked by the tests: a snake's tail is lower than its head, a ladder's top is higher than its foot,
 * no square is used by two jumps, and no jump lands on the start of another jump (so one roll is one jump).
 */
export interface SnakesLayout {
  name: string;
  /** Snake head -> tail (the tail is lower on the board). */
  snakes: Record<number, number>;
  /** Ladder foot -> top (the top is higher on the board). */
  ladders: Record<number, number>;
}

export const LAYOUTS: SnakesLayout[] = [
  {
    name: 'Classic',
    snakes: { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 },
    ladders: { 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 }
  },
  {
    name: 'Long Slides',
    snakes: { 99: 41, 92: 72, 83: 58, 65: 25, 54: 34, 46: 17, 38: 20, 30: 7 },
    ladders: { 2: 23, 11: 31, 15: 37, 27: 48, 40: 60, 57: 76, 63: 82, 75: 90 }
  },
  {
    name: 'Ladder Alley',
    snakes: { 63: 19, 90: 48, 97: 77, 52: 31, 84: 66 },
    ladders: { 5: 26, 13: 38, 17: 45, 29: 55, 39: 59, 47: 70, 58: 78, 73: 93 }
  },
  {
    name: 'Zig-zag Canyon',
    snakes: { 44: 12, 57: 39, 81: 49, 96: 43, 88: 27 },
    ladders: { 2: 23, 8: 34, 19: 63, 33: 61, 50: 69, 67: 92, 74: 94, 86: 99 }
  },
  {
    name: 'Snake Pit',
    snakes: { 95: 13, 91: 61, 85: 52, 79: 46, 73: 22, 68: 30, 60: 9, 55: 37, 42: 5 },
    ladders: { 3: 18, 10: 28, 16: 45, 24: 48, 31: 57, 40: 66, 64: 83, 88: 100 }
  },
  {
    name: 'Mirror Maze',
    snakes: { 97: 57, 86: 35, 74: 29, 63: 44, 52: 16, 41: 6 },
    ladders: { 2: 20, 12: 40, 21: 38, 33: 62, 48: 75, 67: 89, 78: 96, 91: 100 }
  }
];

/** The board for a game, from its seed. Any whole number works; the same seed always gives the same board. */
export function layoutFor(seed: number): SnakesLayout {
  const n = LAYOUTS.length;
  const s = Number.isSafeInteger(seed) ? seed : 0;
  return LAYOUTS[((s % n) + n) % n];
}
