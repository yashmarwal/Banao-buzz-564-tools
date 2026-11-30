import { Chess } from 'chess.js';
import { NOT_DONE, type Engine, type LogEntry, type Outcome } from './types';

/**
 * Chess, with the rules (castling, en passant, promotion, check, checkmate, stalemate, too little material,
 * threefold repetition, fifty moves) from the chess.js library. Seat 0 is white. On top: resign, and a draw by
 * agreement (one side offers, the other accepts; any move afterwards withdraws the offer).
 *
 * Note: `game` is the library's own board object, and it is changed in place as moves are applied. That is fine
 * because a GameSession only ever keeps its latest state.
 */
export interface ChessState {
  game: Chess;
  fen: string;
  /** Seat to move: 0 white, 1 black. */
  turn: 0 | 1;
  check: boolean;
  lastMove: { from: string; to: string } | null;
  history: string[];
  /** captured[seat] = piece letters that seat has taken. */
  captured: [string[], string[]];
  drawOffer: number | null;
  result: { winner: number | null; draw: boolean; reason: string } | null;
}

const isSquare = (v: unknown): v is string => typeof v === 'string' && /^[a-h][1-8]$/.test(v);

function describe(game: Chess, captured: ChessState['captured'], base: Partial<ChessState>): ChessState {
  let result: ChessState['result'] = base.result ?? null;
  const mover = game.turn() === 'w' ? 1 : 0; // the side that just moved
  if (!result) {
    if (game.isCheckmate()) result = { winner: mover, draw: false, reason: 'checkmate' };
    else if (game.isStalemate()) result = { winner: null, draw: true, reason: 'stalemate' };
    else if (game.isInsufficientMaterial()) result = { winner: null, draw: true, reason: 'not enough material to checkmate' };
    else if (game.isThreefoldRepetition()) result = { winner: null, draw: true, reason: 'the same position three times' };
    else if (game.isDrawByFiftyMoves()) result = { winner: null, draw: true, reason: 'fifty moves without a capture or pawn move' };
  }
  return {
    game, fen: game.fen(), turn: game.turn() === 'w' ? 0 : 1, check: game.inCheck(), lastMove: base.lastMove ?? null,
    history: base.history ?? [], captured, drawOffer: base.drawOffer ?? null, result
  };
}

export const chess: Engine<ChessState> & { fromFen(fen: string): ChessState; legalTargets(state: ChessState, square: string): string[] } = {
  id: 'chess',
  name: 'Chess',
  minPlayers: 2,
  maxPlayers: 2,

  init: () => describe(new Chess(), [[], []], {}),

  /** A position set up from a FEN, for tests and puzzles. */
  fromFen: (fen) => describe(new Chess(fen), [[], []], {}),

  apply(state, entry: LogEntry) {
    if (state.result) return null;
    const seat = entry.seat;
    if (seat !== 0 && seat !== 1) return null;

    if (entry.kind === 'resign') return { ...state, result: { winner: 1 - seat, draw: false, reason: 'resigned' } };
    // in a two-player game, leaving ends it for the other player, the same as resigning
    if (entry.kind === 'leave') return { ...state, result: { winner: 1 - seat, draw: false, reason: 'the other player left the game' } };

    if (entry.kind === 'offer_draw') return state.drawOffer === null ? { ...state, drawOffer: seat } : null;
    if (entry.kind === 'accept_draw') {
      if (state.drawOffer === null || state.drawOffer === seat) return null;
      return { ...state, drawOffer: null, result: { winner: null, draw: true, reason: 'agreed draw' } };
    }

    if (entry.kind !== 'move' || seat !== state.turn) return null;
    const { from, to, promotion } = entry.payload ?? {};
    if (!isSquare(from) || !isSquare(to)) return null;
    if (promotion !== undefined && !(typeof promotion === 'string' && /^[qrbn]$/.test(promotion))) return null;

    let played;
    try {
      played = state.game.move(promotion ? { from, to, promotion } : { from, to });
    } catch {
      return null; // not a legal move (the library throws)
    }
    const captured: ChessState['captured'] = [state.captured[0].slice(), state.captured[1].slice()];
    if (played.captured) captured[seat].push(played.captured);
    return describe(state.game, captured, { lastMove: { from, to }, history: [...state.history, played.san], drawOffer: null });
  },

  outcome(state): Outcome {
    return state.result ? { done: true, winner: state.result.winner, draw: state.result.draw, reason: state.result.reason } : NOT_DONE;
  },

  turn: (state) => (state.result ? null : state.turn),

  /** Squares the piece on `square` may move to, for showing dots. Nothing for the side that is not to move. */
  legalTargets(state, square) {
    if (!isSquare(square) || state.result) return [];
    return [...new Set(state.game.moves({ square: square as any, verbose: true }).map((m) => m.to))];
  }
};
