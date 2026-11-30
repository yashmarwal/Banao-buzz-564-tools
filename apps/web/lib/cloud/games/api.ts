import { callCloud } from '../rpc';
import type { EntryKind, GameId, LogEntry } from './types';

export interface RoomView {
  code: string;
  game: GameId;
  status: 'waiting' | 'playing' | 'finished';
  max_players: number;
  is_host: boolean;
  /** Null when you are only looking at a waiting room. */
  my_seat: number | null;
  players: { seat: number; name: string }[];
}

export interface MovesResult {
  status: RoomView['status'];
  last_seq: number;
  /** The seats of the players who are in the room right now (seen in the last couple of minutes). */
  present: number[];
  moves: LogEntry[];
}

export interface MyRoom { code: string; game: GameId; status: RoomView['status']; is_host: boolean; players: number }

export const rooms = {
  create: (game: GameId, max: number, name: string) => callCloud<{ code: string }>('create_room', { p_game: game, p_max: max, p_name: name }),
  get: (code: string) => callCloud<RoomView>('get_room', { p_code: code }),
  join: (code: string, name: string) => callCloud<RoomView>('join_room', { p_code: code, p_name: name }),
  leave: (code: string) => callCloud<{ ok: true }>('leave_room', { p_code: code }),
  start: (code: string) => callCloud<RoomView>('start_room', { p_code: code }),
  restart: (code: string) => callCloud<RoomView>('restart_room', { p_code: code }),
  moves: (code: string, after: number) => callCloud<MovesResult>('get_moves', { p_code: code, p_after: after }),
  /** Write a player out of the game in progress (their own seat, or one that has been away for a while). */
  leaveGame: (code: string, seq: number, seat: number) => callCloud<{ seq: number }>('leave_game', { p_code: code, p_seq: seq, p_seat: seat }),
  submit: (code: string, seq: number, kind: Exclude<EntryKind, 'start' | 'roll' | 'leave'>, payload: Record<string, unknown> = {}) =>
    callCloud<{ seq: number }>('submit_move', { p_code: code, p_seq: seq, p_kind: kind, p_payload: payload }),
  roll: (code: string, seq: number) => callCloud<{ seq: number; v: number }>('roll_dice', { p_code: code, p_seq: seq }),
  remove: (code: string) => callCloud<{ ok: true }>('delete_room', { p_code: code }),
  mine: () => callCloud<MyRoom[]>('my_rooms')
};
