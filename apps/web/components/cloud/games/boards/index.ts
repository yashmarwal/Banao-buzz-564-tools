import type { ComponentType } from 'react';
import type { GameId } from '@/lib/cloud/games/types';
import type { BoardProps } from './types';
import { TicTacToeBoard } from './TicTacToeBoard';
import { SnakesBoard } from './SnakesBoard';
import { LudoBoard } from './LudoBoard';
import { ChessBoard } from './ChessBoard';

/** The screen for each game that is ready to play. A game is offered in the lobby only once it has an entry here. */
export const BOARDS: Partial<Record<GameId, ComponentType<BoardProps<any>>>> = {
  tictactoe: TicTacToeBoard,
  snakes: SnakesBoard,
  ludo: LudoBoard,
  chess: ChessBoard
};
