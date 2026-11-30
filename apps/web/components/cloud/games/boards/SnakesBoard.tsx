'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cellCenter, type SnakesState } from '@/lib/cloud/games/snakes';
import { SEAT_COLOURS } from '@/lib/cloud/games/registry';
import { DiceBox } from './DiceBox';
import type { BoardProps } from './types';

const CELL = 10;
/** Pieces are drawn this size; two side by side (or four in a 2 x 2 block) still fit inside one square. */
const RADIUS = 2.3;
/** Time for one square when a piece walks, and for the slide or climb after it lands on a snake or ladder. */
const STEP_MS = 170;
const JUMP_MS = 480;

const centre = (n: number) => {
  const { col, row } = cellCenter(n);
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
};

/**
 * Where a piece is drawn inside its square. Alone it sits in the middle; with others on the same square they share it
 * (two side by side, or a 2 x 2 block), each still inside the square.
 */
function spread(index: number, count: number): [number, number] {
  if (count <= 1) return [0, 0];
  if (count === 2) return [index === 0 ? -RADIUS : RADIUS, 0];
  return [index % 2 === 0 ? -RADIUS : RADIUS, index < 2 ? -RADIUS : RADIUS];
}

function Ladder({ from, to }: { from: number; to: number }) {
  const a = centre(from), b = centre(to);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len; // across the ladder
  const off = 1.1;
  const rungs = Math.max(2, Math.floor(len / 4));
  return (
    <g stroke="#9A6B3A" strokeLinecap="round" aria-hidden="true">
      <line x1={a.x + nx * off} y1={a.y + ny * off} x2={b.x + nx * off} y2={b.y + ny * off} strokeWidth="0.8" />
      <line x1={a.x - nx * off} y1={a.y - ny * off} x2={b.x - nx * off} y2={b.y - ny * off} strokeWidth="0.8" />
      {Array.from({ length: rungs }, (_, i) => {
        const t = (i + 0.5) / rungs;
        const cx = a.x + dx * t, cy = a.y + dy * t;
        return <line key={i} x1={cx + nx * off} y1={cy + ny * off} x2={cx - nx * off} y2={cy - ny * off} strokeWidth="0.6" />;
      })}
    </g>
  );
}

function Snake({ head, tail, bend }: { head: number; tail: number; bend: number }) {
  const h = centre(head), t = centre(tail);
  const dx = t.x - h.x, dy = t.y - h.y, len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const cx = (h.x + t.x) / 2 + nx * len * 0.22 * bend, cy = (h.y + t.y) / 2 + ny * len * 0.22 * bend;
  return (
    <g aria-hidden="true">
      <path d={`M ${h.x} ${h.y} Q ${cx} ${cy} ${t.x} ${t.y}`} fill="none" stroke="#2F9E5A" strokeWidth="1.9" strokeLinecap="round" />
      <path d={`M ${h.x} ${h.y} Q ${cx} ${cy} ${t.x} ${t.y}`} fill="none" stroke="#B7E9C6" strokeWidth="0.5" strokeLinecap="round" strokeDasharray="1.2 1.6" />
      <circle cx={h.x} cy={h.y} r="1.9" fill="#1F7A44" />
      <circle cx={h.x - 0.7} cy={h.y - 0.5} r="0.45" fill="#fff" />
      <circle cx={h.x + 0.7} cy={h.y - 0.5} r="0.45" fill="#fff" />
    </g>
  );
}

/**
 * Where each piece is drawn. When a roll arrives, the piece that moved walks square by square to where it landed, then
 * slides along the snake or climbs the ladder. Everyone else is simply where the rules put them.
 */
function useShownPositions(state: SnakesState): number[] {
  const [shown, setShown] = useState<number[]>(state.pos);
  const seen = useRef(state.last);

  useEffect(() => {
    const last = state.last;
    if (!last || last === seen.current || last.to === last.from) {
      seen.current = last;
      setShown(state.pos);
      return undefined;
    }
    seen.current = last;
    // The piece starts where it was, then visits each square of the roll, then jumps if the roll landed on a snake or ladder.
    const start = state.pos.slice();
    start[last.seat] = last.from;
    setShown(start);
    const timers: number[] = [];
    let at = 0;
    for (let sq = last.from + 1; sq <= last.from + last.v; sq++) {
      at += STEP_MS;
      const square = sq;
      timers.push(window.setTimeout(() => setShown((p) => withSeat(p, last.seat, square)), at));
    }
    if (last.jump) {
      at += JUMP_MS;
      timers.push(window.setTimeout(() => setShown((p) => withSeat(p, last.seat, last.to)), at));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [state]);

  return shown;
}

const withSeat = (positions: number[], seat: number, square: number): number[] => {
  const copy = positions.slice();
  copy[seat] = square;
  return copy;
};

export function SnakesBoard({ state, names, outcome, canAct, busy, roll }: BoardProps<SnakesState>) {
  const last = state.last;
  const { snakes, ladders } = state.layout;
  const shown = useShownPositions(state);
  let hint = canAct ? 'It is your turn. Roll the dice.' : outcome.done ? 'The game is over.' : 'Wait for your turn.';
  if (last) {
    let how = `is now on ${last.to}`;
    if (last.jump === 'ladder') how = `climbed a ladder to ${last.to}`;
    else if (last.jump === 'snake') how = `slid down a snake to ${last.to}`;
    else if (last.to === last.from) how = `needs the exact number to land on 100, so stays on ${last.from}`;
    hint = `${names[last.seat]} rolled ${last.v} and ${how}.${canAct ? ' Your turn.' : ''}`;
  }

  // Pieces on the same square share it: each gets its own place inside the square.
  const onSquare = new Map<number, number[]>();
  shown.forEach((p, s) => {
    if (p === 0) return;
    onSquare.set(p, [...(onSquare.get(p) ?? []), s]);
  });
  const pieces = shown.map((p, s) => {
    if (p === 0 || state.gone[s]) return null; // someone who has left has no pieces on the board
    const sharing = onSquare.get(p)!;
    const [ox, oy] = spread(sharing.indexOf(s), sharing.length);
    const c = centre(p);
    return { s, x: c.x + ox, y: c.y + oy };
  }).filter((x): x is { s: number; x: number; y: number } => x !== null);

  return (
    <div className="space-y-3">
      <svg viewBox="0 0 100 100" role="group" aria-label="Snakes and ladders board" className="mx-auto h-auto w-full max-w-[560px] rounded-2xl border-2 border-pop-ink bg-white dark:border-black">
        {Array.from({ length: 100 }, (_, i) => {
          const n = i + 1;
          const { col, row } = cellCenter(n);
          return (
            <g key={n} aria-hidden="true">
              <rect x={col * CELL} y={row * CELL} width={CELL} height={CELL} fill={(col + row) % 2 === 0 ? '#FFF6DC' : '#FFEBC2'} stroke="#E6D3A3" strokeWidth="0.15" />
            </g>
          );
        })}
        {Object.entries(ladders).map(([from, to]) => <Ladder key={`l${from}`} from={Number(from)} to={to} />)}
        {Object.entries(snakes).map(([head, tail], i) => <Snake key={`s${head}`} head={Number(head)} tail={tail} bend={i % 2 === 0 ? 1 : -1} />)}
        {Array.from({ length: 100 }, (_, i) => {
          // the numbers go on top of the snakes and ladders, with a pale outline so they stay readable
          const { col, row } = cellCenter(i + 1);
          return <text key={`n${i}`} x={col * CELL + 1} y={row * CELL + 3.3} fontSize="2.7" fontWeight="800" fill="#6B5B38" stroke="#FFF6DC" strokeWidth="0.7" paintOrder="stroke" aria-hidden="true">{i + 1}</text>;
        })}
        {pieces.map(({ s, x, y }) => (
          <g key={s} style={{ transform: `translate(${x}px, ${y}px)`, transition: `transform ${STEP_MS - 30}ms ease-out` }} opacity={state.out[s] ? 0.35 : 1}>
            <circle r={RADIUS} fill={SEAT_COLOURS[s]} stroke="#111" strokeWidth="0.5" />
            <text y="0.85" textAnchor="middle" fontSize="2.4" fontWeight="800" fill="#fff" aria-hidden="true">{s + 1}</text>
          </g>
        ))}
      </svg>

      <ul className="flex flex-wrap gap-2 text-[12.5px] font-bold" aria-label="Where everyone is">
        {state.pos.map((p, s) => (
          <li key={s} className="flex items-center gap-1.5 rounded-full border-2 border-border-strong bg-canvas px-2.5 py-1">
            <span className="h-3 w-3 rounded-full border border-pop-ink" style={{ background: SEAT_COLOURS[s] }} aria-hidden="true" />
            {names[s]}: {state.gone[s] ? 'has left the game' : p === 0 ? 'not on the board yet' : `square ${p}`}{state.out[s] && !state.gone[s] ? ' (resigned)' : ''}
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-text-muted">Board: {state.layout.name}. Chosen at random for this game.</p>

      <DiceBox value={last ? last.v : null} canRoll={canAct && !outcome.done} busy={busy} onRoll={roll} hint={hint} />
    </div>
  );
}
