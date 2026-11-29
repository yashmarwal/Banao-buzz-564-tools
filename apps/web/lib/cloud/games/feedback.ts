/**
 * Sound and vibration for the game rooms. Everything is made here with Web Audio (no sound files), kept quiet on
 * purpose: a soft tick for a move, a dice rattle for a roll, a gentle chime when it is your turn. Sound and vibration
 * can be switched off by the player, and are remembered on this device only.
 *
 * Browsers only let a page make sound after the player has touched it, so the first press of any button (or a tap
 * on the board) unlocks it. Until then the cues are simply not played.
 */

export type Cue = 'place' | 'roll' | 'capture' | 'slide' | 'climb' | 'turn' | 'win' | 'end';

const PREF_KEY = 'banao_game_feedback';

/** On unless the player has turned it off. Storage can be blocked (private windows), so every read is guarded. */
export function feedbackOn(): boolean {
  try {
    return typeof localStorage === 'undefined' || localStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setFeedbackOn(on: boolean): void {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off');
  } catch {
    // not remembered on this device; still applies until the page is closed
  }
  feedbackPrefChanged.forEach((listener) => listener(on));
}

const feedbackPrefChanged = new Set<(on: boolean) => void>();
/** Called when the player switches sound and vibration on or off, so every open screen agrees. */
export function onFeedbackChange(listener: (on: boolean) => void): () => void {
  feedbackPrefChanged.add(listener);
  return () => feedbackPrefChanged.delete(listener);
}

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let bus: GainNode | null = null;

function context(): { ctx: Ctx; bus: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    // one quiet output stage for every cue: a soft roll-off keeps the sounds from ever being harsh
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 3200;
    bus = ctx.createGain();
    bus.gain.value = 0.9;
    bus.connect(lowpass).connect(ctx.destination);
  }
  return ctx && bus ? { ctx, bus } : null;
}

/** Call from a press or tap, so the browser lets the page make sound. Safe to call again and again. */
export function unlockFeedback(): void {
  const c = context();
  if (c && c.ctx.state === 'suspended') void c.ctx.resume().catch(() => {});
}

interface Note {
  freq: number;
  at: number; // seconds from now
  dur: number;
  gain: number;
  type?: OscillatorType;
  /** Glide to this frequency over the note (a slide). */
  to?: number;
}

function play(notes: Note[]): void {
  const c = context();
  if (!c) return;
  const { ctx: a, bus: out } = c;
  const now = a.currentTime;
  for (const n of notes) {
    const start = now + n.at;
    const osc = a.createOscillator();
    const env = a.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.freq, start);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, start + n.dur);
    // a quick fade-in (no click) and a smooth fade-out
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(n.gain, start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
    osc.connect(env).connect(out);
    osc.start(start);
    osc.stop(start + n.dur + 0.02);
  }
}

/** A short burst of soft noise, for the rattle of dice. */
function rattle(at: number): void {
  const c = context();
  if (!c) return;
  const { ctx: a, bus: out } = c;
  const length = Math.floor(a.sampleRate * 0.03);
  const buffer = a.createBuffer(1, length, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = a.createBufferSource();
  const band = a.createBiquadFilter();
  const env = a.createGain();
  src.buffer = buffer;
  band.type = 'bandpass';
  band.frequency.value = 2200;
  band.Q.value = 1.2;
  env.gain.value = 0.05;
  src.connect(band).connect(env).connect(out);
  src.start(a.currentTime + at);
}

const CUES: Record<Cue, () => void> = {
  // a soft wooden tick
  place: () => play([{ freq: 880, at: 0, dur: 0.05, gain: 0.04 }, { freq: 170, at: 0, dur: 0.07, gain: 0.03, to: 140 }]),
  // three rattles, then a settle
  roll: () => {
    rattle(0);
    rattle(0.045);
    rattle(0.095);
    play([{ freq: 200, at: 0.12, dur: 0.07, gain: 0.03, to: 160 }]);
  },
  // a short falling pair: something was knocked off the board
  capture: () => play([{ freq: 520, at: 0, dur: 0.17, gain: 0.05, to: 330 }, { freq: 260, at: 0.02, dur: 0.12, gain: 0.02, type: 'triangle' }]),
  // a soft slide down for a snake, a rise for a ladder
  slide: () => play([{ freq: 660, at: 0, dur: 0.26, gain: 0.035, type: 'triangle', to: 300 }]),
  climb: () => play([{ freq: 330, at: 0, dur: 0.26, gain: 0.035, type: 'triangle', to: 660 }]),
  // your turn: two gentle notes (E5 then A5)
  turn: () => play([{ freq: 659, at: 0, dur: 0.14, gain: 0.045 }, { freq: 880, at: 0.11, dur: 0.18, gain: 0.045 }]),
  // a short rising arpeggio that ends on a held note
  win: () => play([
    { freq: 523, at: 0, dur: 0.14, gain: 0.05 },
    { freq: 659, at: 0.11, dur: 0.14, gain: 0.05 },
    { freq: 784, at: 0.22, dur: 0.16, gain: 0.05 },
    { freq: 1046, at: 0.34, dur: 0.3, gain: 0.04 }
  ]),
  // someone else finished: a soft falling pair
  end: () => play([{ freq: 392, at: 0, dur: 0.16, gain: 0.035 }, { freq: 330, at: 0.14, dur: 0.22, gain: 0.035 }])
};

/** Play a cue, if sound is on. Quiet by design; a missing audio system is simply silent. */
export function playCue(cue: Cue): void {
  if (!feedbackOn()) return;
  try {
    CUES[cue]();
  } catch {
    // audio is an extra, never a reason for a game to break
  }
}

/** A short buzz when it becomes your turn, where the device can vibrate. */
export function vibrateTurn(): void {
  if (!feedbackOn()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate([40, 60, 40]);
  } catch {
    // some browsers refuse vibration without a press first; nothing else depends on it
  }
}

/**
 * Which cues one batch of new game entries should make, for this player. Pure, so it can be tested. `entries` are the
 * new entries in order; `last` is the game's latest `last` record (the snakes or ludo move just applied), when it has one.
 */
export function cuesFor(
  game: string,
  entries: { kind: string; seat: number | null }[],
  last: { jump?: string | null; captured?: number } | null,
  done: { winner: number | null; draw: boolean } | null,
  mySeat: number
): Cue[] {
  const cues: Cue[] = [];
  entries.forEach((entry, i) => {
    const latest = i === entries.length - 1;
    if (entry.kind === 'roll') {
      cues.push('roll');
      if (latest && game === 'snakes' && last?.jump === 'snake') cues.push('slide');
      else if (latest && game === 'snakes' && last?.jump === 'ladder') cues.push('climb');
    } else if (entry.kind === 'move') {
      cues.push(latest && game === 'ludo' && (last?.captured ?? 0) > 0 ? 'capture' : 'place');
    }
  });
  if (done) cues.push(!done.draw && done.winner === mySeat ? 'win' : 'end');
  return cues;
}

/** Should the turn chime and buzz play: only when the turn has just come to this player, in a game still going. */
export function turnCameToMe(prevTurn: number | null, nextTurn: number | null, mySeat: number, done: boolean): boolean {
  return !done && nextTurn === mySeat && prevTurn !== mySeat;
}
