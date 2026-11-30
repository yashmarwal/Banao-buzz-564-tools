import { isInt, NOT_DONE, type Engine, type LogEntry, type Outcome } from './types';

/**
 * Ludo, with these house rules (shown to players too):
 *  - 2 to 4 players, 4 tokens each. Two players sit opposite each other.
 *  - A token leaves the yard only on a 6, onto its colour's start square.
 *  - A 6 gives another roll; three 6s in a row lose the turn (the third 6 is not played).
 *  - Landing on an opponent sends their token back to its yard, unless it stands on a safe square.
 *    Safe squares: the four start squares and the four star squares, 8 squares on from each start.
 *  - A token travels 56 squares from its start: 50 on the shared track after the start square, then 5 up its own
 *    home column, then home. It needs the exact number to get home. Tokens in the home column cannot be captured.
 *  - If a roll gives no legal move the turn passes; if it gives exactly one, that token moves by itself.
 *  - First to bring all four tokens home wins.
 */
export const TRACK = 52;
export const HOME = 56;
export const IN_YARD = -1;

/** Colour 0 to 3 for a seat: two players take opposite colours. */
export const colourOf = (players: number, seat: number): number => (players === 2 ? seat * 2 : seat);

/** The shared-track square (0 to 51) a token is on, or null in the yard or the home column. `progress` is steps from its start. */
export function cellOf(colour: number, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (13 * colour + progress) % TRACK;
}

export const isSafeCell = (cell: number): boolean => cell % 13 === 0 || cell % 13 === 8;

export interface LudoState {
  players: number;
  /** Per seat, four tokens: -1 in the yard, 0 to 50 on the track, 51 to 55 in the home column, 56 home. */
  tokens: number[][];
  turn: number;
  phase: 'roll' | 'move';
  roll: number | null;
  sixes: number;
  out: boolean[];
  /** Players who have left the room: their tokens are taken off the board. */
  gone: boolean[];
  winner: number | null;
  reason: string | null;
  last: { seat: number; kind: 'roll' | 'move' | 'pass'; v: number; token: number | null; captured: number; reason?: 'three_sixes' | 'no_move' } | null;
}

const nextSeat = (out: boolean[], from: number): number => {
  for (let i = 1; i <= out.length; i++) {
    const seat = (from + i) % out.length;
    if (!out[seat]) return seat;
  }
  return from;
};

/** Which of a seat's tokens could move with this roll. */
export function legalTokens(tokens: number[], v: number): number[] {
  const legal: number[] = [];
  tokens.forEach((p, i) => {
    if (p === IN_YARD ? v === 6 : p + v <= HOME) legal.push(i);
  });
  return legal;
}

function passTurn(state: LudoState, seat: number, v: number, reason: 'three_sixes' | 'no_move'): LudoState {
  return { ...state, phase: 'roll', roll: null, sixes: 0, turn: nextSeat(state.out, seat), last: { seat, kind: 'pass', v, token: null, captured: 0, reason } };
}

function moveToken(state: LudoState, seat: number, token: number, v: number): LudoState {
  const tokens = state.tokens.map((t) => t.slice());
  const from = tokens[seat][token];
  const to = from === IN_YARD ? 0 : from + v;
  tokens[seat][token] = to;

  let captured = 0;
  const cell = cellOf(colourOf(state.players, seat), to);
  if (cell !== null && !isSafeCell(cell)) {
    for (let other = 0; other < state.players; other++) {
      if (other === seat || state.out[other]) continue;
      tokens[other] = tokens[other].map((p) => {
        if (cellOf(colourOf(state.players, other), p) === cell) { captured++; return IN_YARD; }
        return p;
      });
    }
  }

  const last = { seat, kind: 'move' as const, v, token, captured };
  if (tokens[seat].every((p) => p === HOME)) return { ...state, tokens, phase: 'roll', roll: null, last, winner: seat, reason: 'all four tokens home' };
  // a six earns another roll for the same player; anything else hands over
  return v === 6
    ? { ...state, tokens, phase: 'roll', roll: null, last }
    : { ...state, tokens, phase: 'roll', roll: null, sixes: 0, turn: nextSeat(state.out, seat), last };
}

export const ludo: Engine<LudoState> = {
  id: 'ludo',
  name: 'Ludo',
  minPlayers: 2,
  maxPlayers: 4,

  init: (players) => ({
    players, tokens: Array.from({ length: players }, () => [IN_YARD, IN_YARD, IN_YARD, IN_YARD]), turn: 0, phase: 'roll', roll: null, sixes: 0,
    out: Array(players).fill(false), gone: Array(players).fill(false), winner: null, reason: null, last: null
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
      if (state.turn !== seat) return { ...state, out, gone };
      return { ...state, out, gone, phase: 'roll', roll: null, sixes: 0, turn: nextSeat(out, seat) };
    }
    if (seat !== state.turn) return null;

    if (entry.kind === 'roll') {
      if (state.phase !== 'roll') return null;
      const v = entry.payload?.v;
      if (!isInt(v, 1, 6)) return null;
      const sixes = v === 6 ? state.sixes + 1 : 0;
      if (sixes === 3) return passTurn(state, seat, v, 'three_sixes');
      const legal = legalTokens(state.tokens[seat], v);
      if (legal.length === 0) return passTurn(state, seat, v, 'no_move');
      const rolled: LudoState = { ...state, sixes, last: { seat, kind: 'roll', v, token: null, captured: 0 } };
      if (legal.length === 1) return moveToken(rolled, seat, legal[0], v);
      return { ...rolled, phase: 'move', roll: v };
    }

    if (entry.kind === 'move') {
      if (state.phase !== 'move' || state.roll === null) return null;
      const token = entry.payload?.token;
      if (!isInt(token, 0, 3) || !legalTokens(state.tokens[seat], state.roll).includes(token)) return null;
      return moveToken(state, seat, token, state.roll);
    }
    return null;
  },

  outcome(state): Outcome {
    return state.winner !== null ? { done: true, winner: state.winner, draw: false, reason: state.reason ?? undefined } : NOT_DONE;
  },

  turn: (state) => (state.winner !== null ? null : state.turn)
};
