import type { Engine, LogEntry } from './types';

/**
 * One browser's view of one room's games: the engine, the players, and the position reached by replaying the log. New
 * entries are fed in as they arrive (in any order, or twice); they are applied strictly in sequence, so two browsers
 * that have seen the same entries are always in exactly the same position.
 *
 * A `start` entry begins a game. The first one starts the room's first game; a later one (a rematch in the same room)
 * starts again from an empty board, and the log before it stays where it is.
 */
export class GameSession<S> {
  state: S;
  /** The highest entry applied so far (-1 before the start entry). */
  lastSeq = -1;
  /** The number of the start entry of the game being played, or null before the first one. */
  startSeq: number | null = null;
  /** Entries the rules refused, by number, in the game being played. The screen can say "that move was not allowed". */
  ignored: number[] = [];
  private waiting = new Map<number, LogEntry>();

  constructor(readonly engine: Engine<S>, readonly players: number) {
    this.state = engine.init(players, 0);
  }

  ingest(entries: LogEntry[]): void {
    for (const e of entries) if (e.seq > this.lastSeq) this.waiting.set(e.seq, e);
    for (let next = this.waiting.get(this.lastSeq + 1); next; next = this.waiting.get(this.lastSeq + 1)) {
      this.waiting.delete(next.seq);
      this.lastSeq = next.seq;
      if (next.kind === 'start') {
        this.state = this.engine.init(this.players, Number(next.payload?.seed) || 0);
        this.startSeq = next.seq;
        this.ignored = [];
        continue;
      }
      const after = this.engine.apply(this.state, next);
      if (after === null) this.ignored.push(next.seq);
      else this.state = after;
    }
  }
}
