import { HOME, IN_YARD, cellOf, isSafeCell } from './ludo';

/**
 * Where everything on the Ludo board is drawn, on a 15 x 15 grid of squares (column, row from the top left).
 * Colour 0 starts on the left arm, 1 on the top arm, 2 on the right arm, 3 on the bottom arm, going clockwise.
 * scripts/test-phase31-board-layouts.mjs checks this against the rules.
 */
export const TRACK_CELLS: [number, number][] = [
  // left arm, top row, heading right: colour 0 starts here
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  // up the left side of the top arm
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  // across the top
  [7, 0], [8, 0],
  // down the right side of the top arm: colour 1 starts at index 13
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  // right arm, top row, heading right
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  // down the right edge
  [14, 7], [14, 8],
  // right arm, bottom row, heading left: colour 2 starts at index 26
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  // down the right side of the bottom arm
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  // across the bottom
  [7, 14], [6, 14],
  // up the left side of the bottom arm: colour 3 starts at index 39
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  // left arm, bottom row, heading left
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  // up the left edge, back to the start
  [0, 7], [0, 6]
];

/** The five squares of each colour's own column leading to the middle (progress 51 to 55). */
export const HOME_COLUMNS: [number, number][][] = [
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]
];

/** Where a token waits in its yard (centre of the spot, in square units). */
export const YARD_SPOTS: [number, number][][] = [
  [[1.5, 1.5], [4.5, 1.5], [1.5, 4.5], [4.5, 4.5]],
  [[10.5, 1.5], [13.5, 1.5], [10.5, 4.5], [13.5, 4.5]],
  [[10.5, 10.5], [13.5, 10.5], [10.5, 13.5], [13.5, 13.5]],
  [[1.5, 10.5], [4.5, 10.5], [1.5, 13.5], [4.5, 13.5]]
];

/** Where finished tokens sit, just inside the middle on the colour's own side. */
const HOME_SLOTS: [number, number][] = [[6.6, 7.5], [7.5, 6.6], [8.4, 7.5], [7.5, 8.4]];
const HOME_SPREAD: [number, number][] = [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]];

/** Track squares marked as safe (the four starts and the four stars). */
export const SAFE_TRACK_INDEXES: number[] = Array.from({ length: 52 }, (_, i) => i).filter(isSafeCell);

/** The point (in square units) a token is drawn at. `index` (0 to 3) tells apart tokens that share a spot. */
export function tokenPoint(colour: number, progress: number, index: number): { x: number; y: number } {
  if (progress === IN_YARD) {
    const [x, y] = YARD_SPOTS[colour][index];
    return { x, y };
  }
  if (progress === HOME) {
    const [x, y] = HOME_SLOTS[colour];
    return { x: x + HOME_SPREAD[index][0], y: y + HOME_SPREAD[index][1] };
  }
  const track = cellOf(colour, progress);
  const [c, r] = track !== null ? TRACK_CELLS[track] : HOME_COLUMNS[colour][progress - 51];
  return { x: c + 0.5, y: r + 0.5 };
}
