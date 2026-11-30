import { isInt, NOT_DONE, type Engine, type LogEntry, type Outcome } from './types';
import { layoutFor, LAYOUTS, type SnakesLayout } from './snakes-layouts';

/** The classic board's jumps, for the tests and anything that wants a fixed board. Games use their own (see layoutFor). */
export const SNAKES: Record<number, number> = LAYOUTS[0].snakes;
export const LADDERS: Record<number, number> = LAYOUTS[0].ladders;

/** Where square n (1 to 100) is drawn on a 10 x 10 board: square 1 bottom left, the rows zig-zag, 100 top left. */
export function cellCenter(n: number): { col: number; row: number } {
  const index = n - 1;
  const fromBottom = Math.floor(index / 10);
  const along = index % 10;
  return { col: fromBottom % 2 === 0 ? along : 9 - along, row: 9 - fromBottom };
}

export interface SnakesState {
  players: number;
  /** The board this game is played on. */
  layout: SnakesLayout;
  /** Square each player is on (0 = not on the board yet). */
  pos: number[];
  turn: number;
  out: boolean[];
  /** Players who have left the room: their pieces are taken off the board. */
  gone: boolean[];
  winner: number | null;
  reason: string | null;
  last: { seat: number; v: number; from: number; to: number; jump: 'snake' | 'ladder' | null } | null;
}

const nextSeat = (out: boolean[], from: number): number => {
  for (let i = 1; i <= out.length; i++) {
    const seat = (from + i) % out.length;
    if (!out[seat]) return seat;
  }
  return from;
};

export const snakes: Engine<SnakesState> = {
  id: 'snakes',
  name: 'Snakes & Ladders',
  minPlayers: 2,
  maxPlayers: 4,

  init: (players, seed = 0) => ({
    players, layout: layoutFor(seed), pos: Array(players).fill(0), turn: 0, out: Array(players).fill(false), gone: Array(players).fill(false),
    winner: null, reason: null, last: null
  }),

  apply(state, entry: LogEntry) {
    if (state.winner !== null) return null;
    const seat = entry.seat;
    if (!isInt(seat, 0, state.players - 1) || state.out[seat]) return null;

    if (entry.kind === 'resign' || entry.kind === 'leave') {
      const out = state.out.slice();
      out[seat] = true;
      const gone = entry.kind === 'leave' ? state.gone.map((g, i) => g || i === seat) : state.gone;
      const left = out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
      if (left.length === 1) {
        return { ...state, out, gone, winner: left[0], reason: entry.kind === 'leave' ? 'the others left the game' : 'everyone else resigned' };
      }
      return { ...state, out, gone, turn: state.turn === seat ? nextSeat(out, seat) : state.turn };
    }

    if (entry.kind !== 'roll' || seat !== state.turn) return null;
    const v = entry.payload?.v;
    if (!isInt(v, 1, 6)) return null;

    const from = state.pos[seat];
    let to = from + v;
    let jump: 'snake' | 'ladder' | null = null;
    if (to > 100) {
      to = from; // you have to land on 100 exactly
    } else if (state.layout.snakes[to] !== undefined) {
      to = state.layout.snakes[to];
      jump = 'snake';
    } else if (state.layout.ladders[to] !== undefined) {
      to = state.layout.ladders[to];
      jump = 'ladder';
    }
    const pos = state.pos.slice();
    pos[seat] = to;
    const last = { seat, v, from, to, jump };
    if (to === 100) return { ...state, pos, last, winner: seat, reason: 'reached 100' };
    return { ...state, pos, last, turn: nextSeat(state.out, seat) };
  },

  outcome(state): Outcome {
    return state.winner !== null ? { done: true, winner: state.winner, draw: false, reason: state.reason ?? undefined } : NOT_DONE;
  },

  turn: (state) => (state.winner !== null ? null : state.turn)
};
