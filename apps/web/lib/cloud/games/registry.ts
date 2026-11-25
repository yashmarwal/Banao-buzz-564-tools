import type { Engine, GameId } from './types';
import { tictactoe } from './tictactoe';
import { snakes } from './snakes';
import { ludo } from './ludo';
import { chess } from './chess';
import { colourOf } from './ludo';

export const ENGINES: Record<GameId, Engine<any>> = { tictactoe, snakes, ludo, chess };

export interface GameInfo {
  id: GameId;
  title: string;
  blurb: string;
  /** Allowed player counts. */
  players: number[];
  rules: string[];
}

export const GAMES: GameInfo[] = [
  {
    id: 'tictactoe', title: 'Tic-tac-toe', blurb: 'Three in a row. Quick, for two.', players: [2],
    rules: ['The host plays X and goes first.', 'Take turns putting a mark on an empty square.', 'Three in a row, across, down or corner to corner, wins.']
  },
  {
    id: 'snakes', title: 'Snakes & Ladders', blurb: 'Roll and race to 100. Two to four players.', players: [2, 3, 4],
    rules: ['Take turns to roll the dice. The dice are rolled for you by the server, so they are fair.', 'Ladders lift you up, snakes drop you down.', 'You must land on 100 exactly. A roll that goes past 100 leaves you where you are.']
  },
  {
    id: 'ludo', title: 'Ludo', blurb: 'Bring all four tokens home. Two to four players.', players: [2, 3, 4],
    rules: [
      'Roll a 6 to bring a token out of its yard. A 6 also gives you another roll; three 6s in a row lose your turn.',
      'Move a token the number rolled. Land on an opponent to send their token back to its yard, unless they are on a safe square (the start squares and the stars).',
      'Each token goes round the board, up its own coloured column, and needs the exact number to reach home. First to bring all four home wins.'
    ]
  },
  {
    id: 'chess', title: 'Chess', blurb: 'The full game, for two. The host plays white.', players: [2],
    rules: ['All the usual rules: castling, en passant, promotion, check and checkmate.', 'It is a draw by stalemate, too few pieces, the same position three times, or fifty moves without a capture or pawn move.', 'You can resign, or offer a draw that the other player can accept.']
  }
];

export const gameInfo = (id: GameId): GameInfo => GAMES.find((g) => g.id === id)!;

/** Seat colours, kept the same in every game. */
export const SEAT_COLOURS = ['#E5484D', '#3B82F6', '#22A06B', '#E8A800'] as const;
export const SEAT_COLOUR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'] as const;

/** The colour a seat plays in: the same in every game, except Ludo, where two players sit opposite each other. */
export const seatColour = (game: GameId, players: number, seat: number): string => SEAT_COLOURS[game === 'ludo' ? colourOf(players, seat) : seat];
