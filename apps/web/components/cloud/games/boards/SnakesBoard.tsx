'use client';

import React from 'react';
import { LADDERS, SNAKES, cellCenter, type SnakesState } from '@/lib/cloud/games/snakes';
import { SEAT_COLOURS } from '@/lib/cloud/games/registry';
import { DiceBox } from './DiceBox';
import type { BoardProps } from './types';

const CELL = 10;
const point = (n: number) => {
  const { col, row } = cellCenter(n);
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
};
const TOKEN_OFFSETS = [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]];

function Ladder({ from, to }: { from: number; to: number }) {
  const a = point(from), b = point(to);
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
  const h = point(head), t = point(tail);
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

export function SnakesBoard({ state, names, outcome, canAct, busy, roll }: BoardProps<SnakesState>) {
  const last = state.last;
  let hint = canAct ? 'It is your turn. Roll the dice.' : outcome.done ? 'The game is over.' : 'Wait for your turn.';
  if (last) {
    let how = `is now on ${last.to}`;
    if (last.jump === 'ladder') how = `climbed a ladder to ${last.to}`;
    else if (last.jump === 'snake') how = `slid down a snake to ${last.to}`;
    else if (last.to === last.from) how = `needs the exact number to land on 100, so stays on ${last.from}`;
    hint = `${names[last.seat]} rolled ${last.v} and ${how}.${canAct ? ' Your turn.' : ''}`;
  }
  const waiting = state.pos.map((p, s) => ({ p, s })).filter(({ p }) => p === 0);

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
        {Object.entries(LADDERS).map(([from, to]) => <Ladder key={`l${from}`} from={Number(from)} to={to} />)}
        {Object.entries(SNAKES).map(([head, tail], i) => <Snake key={`s${head}`} head={Number(head)} tail={tail} bend={i % 2 === 0 ? 1 : -1} />)}
        {Array.from({ length: 100 }, (_, i) => {
          // the numbers go on top of the snakes and ladders, with a pale outline so they stay readable
          const { col, row } = cellCenter(i + 1);
          return <text key={`n${i}`} x={col * CELL + 1} y={row * CELL + 3.3} fontSize="2.7" fontWeight="800" fill="#6B5B38" stroke="#FFF6DC" strokeWidth="0.7" paintOrder="stroke" aria-hidden="true">{i + 1}</text>;
        })}
        {state.pos.map((p, s) => {
          if (p === 0) return null;
          const c = point(p);
          const [ox, oy] = TOKEN_OFFSETS[s];
          return (
            <g key={s} style={{ transform: `translate(${c.x + ox}px, ${c.y + oy}px)`, transition: 'transform 600ms ease' }} opacity={state.out[s] ? 0.35 : 1}>
              <circle r="2.5" fill={SEAT_COLOURS[s]} stroke="#111" strokeWidth="0.5" />
              <text y="0.9" textAnchor="middle" fontSize="2.6" fontWeight="800" fill="#fff">{s + 1}</text>
            </g>
          );
        })}
      </svg>

      <ul className="flex flex-wrap gap-2 text-[12.5px] font-bold" aria-label="Where everyone is">
        {state.pos.map((p, s) => (
          <li key={s} className="flex items-center gap-1.5 rounded-full border-2 border-border-strong bg-canvas px-2.5 py-1">
            <span className="h-3 w-3 rounded-full border border-pop-ink" style={{ background: SEAT_COLOURS[s] }} aria-hidden="true" />
            {names[s]}: {p === 0 ? 'not on the board yet' : `square ${p}`}{state.out[s] ? ' (resigned)' : ''}
          </li>
        ))}
      </ul>
      {waiting.length === 0 ? null : <p className="sr-only">Players at the start: {waiting.map(({ s }) => names[s]).join(', ')}</p>}

      <DiceBox value={last ? last.v : null} canRoll={canAct && !outcome.done} busy={busy} onRoll={roll} hint={hint} />
    </div>
  );
}
