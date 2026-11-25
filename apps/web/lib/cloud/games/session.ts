import type { Engine, LogEntry } from './types';

/**
 * One browser's view of one game: the engine, the players, and the position reached by replaying the log. New entries
 * are fed in as they arrive (in any order, or twice); they are applied strictly in sequence, so two browsers that have
 * seen the same entries are always in exactly the same position.
 */
export class GameSession<S> {
  state: S;
  /** The highest entry applied so far (-1 before the start entry). */
  lastSeq = -1;
  /** Entries the rules refused, by number. The screen can say "that move was not allowed". */
  ignored: number[] = [];
  private waiting = new Map<number, LogEntry>();

  constructor(readonly engine: Engine<S>, readonly players: number) {
    this.state = engine.init(players);
  }

  ingest(entries: LogEntry[]): void {
    for (const e of entries) if (e.seq > this.lastSeq) this.waiting.set(e.seq, e);
    for (let next = this.waiting.get(this.lastSeq + 1); next; next = this.waiting.get(this.lastSeq + 1)) {
      this.waiting.delete(next.seq);
      this.lastSeq = next.seq;
      if (next.kind === 'start') continue;
      const after = this.engine.apply(this.state, next);
      if (after === null) this.ignored.push(next.seq);
      else this.state = after;
    }
  }
}
