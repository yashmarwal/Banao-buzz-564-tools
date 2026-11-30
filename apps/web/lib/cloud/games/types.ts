export type GameId = 'tictactoe' | 'snakes' | 'ludo' | 'chess';

/** What the database stores for each step of a game. `start` is entry 0; `roll` entries come from the database's dice. */
export type EntryKind = 'start' | 'move' | 'roll' | 'resign' | 'leave' | 'offer_draw' | 'accept_draw' | 'end';

export interface LogEntry {
  seq: number;
  /** Who made it, as decided by the database from who called. Null for `start`. */
  seat: number | null;
  kind: EntryKind;
  payload: Record<string, any>;
}

export interface Outcome {
  done: boolean;
  /** Seat that won, or null. */
  winner: number | null;
  draw: boolean;
  reason?: string;
}

/**
 * The rules of one game as pure code. `apply` returns the next state, or null when the entry is not allowed (illegal,
 * out of turn, wrong seat, nonsense, or after the end). Every browser runs the same log through the same rules, so a
 * null is a null for everyone and a cheater's entry changes nothing.
 */
export interface Engine<S> {
  id: GameId;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  /** The starting position. `seed` comes from the game's start entry (the database makes it), so it is the same for everyone. */
  init(players: number, seed?: number): S;
  apply(state: S, entry: LogEntry): S | null;
  outcome(state: S): Outcome;
  /** The seat whose action is expected next, or null when the game is over. */
  turn(state: S): number | null;
}

export const NOT_DONE: Outcome = { done: false, winner: null, draw: false };

/** Whole numbers only, and in range. Anything else in an entry is rejected, never coerced. */
export const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
