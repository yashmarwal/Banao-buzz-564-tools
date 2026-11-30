import { isInt, NOT_DONE, type Engine, type LogEntry, type Outcome } from './types';

export const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]
] as const;

export interface TicTacToeState {
  /** 0 for X (seat 0), 1 for O (seat 1), null for empty. */
  board: (number | null)[];
  turn: 0 | 1;
  winner: number | null;
  draw: boolean;
  reason: string | null;
  /** The square played last, to highlight. */
  last: number | null;
  /** The three squares of the winning line. */
  line: readonly number[] | null;
}

export const tictactoe: Engine<TicTacToeState> = {
  id: 'tictactoe',
  name: 'Tic-tac-toe',
  minPlayers: 2,
  maxPlayers: 2,

  init: () => ({ board: Array(9).fill(null), turn: 0, winner: null, draw: false, reason: null, last: null, line: null }),

  apply(state, entry: LogEntry) {
    if (state.winner !== null || state.draw) return null;
    if (entry.seat !== 0 && entry.seat !== 1) return null;

    if (entry.kind === 'resign') return { ...state, winner: 1 - entry.seat, reason: 'resigned' };
    // in a two-player game, leaving ends it for the other player, the same as resigning
    if (entry.kind === 'leave') return { ...state, winner: 1 - entry.seat, reason: 'the other player left the game' };
    if (entry.kind !== 'move' || entry.seat !== state.turn) return null;

    const cell = entry.payload?.cell;
    if (!isInt(cell, 0, 8) || state.board[cell] !== null) return null;

    const board = state.board.slice();
    board[cell] = entry.seat;
    const line = WIN_LINES.find((l) => l.every((c) => board[c] === entry.seat)) ?? null;
    if (line) return { ...state, board, last: cell, winner: entry.seat, reason: 'three in a row', line };
    if (board.every((c) => c !== null)) return { ...state, board, last: cell, draw: true, reason: 'board full' };
    return { ...state, board, last: cell, turn: (1 - entry.seat) as 0 | 1 };
  },

  outcome(state): Outcome {
    if (state.winner !== null) return { done: true, winner: state.winner, draw: false, reason: state.reason ?? undefined };
    if (state.draw) return { done: true, winner: null, draw: true, reason: state.reason ?? undefined };
    return NOT_DONE;
  },

  turn: (state) => (state.winner !== null || state.draw ? null : state.turn)
};
