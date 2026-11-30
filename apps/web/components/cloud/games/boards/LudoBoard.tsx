'use client';

import React from 'react';
import { HOME, IN_YARD, colourOf, legalTokens, type LudoState } from '@/lib/cloud/games/ludo';
import { HOME_COLUMNS, SAFE_TRACK_INDEXES, TRACK_CELLS, YARD_SPOTS, tokenPoint } from '@/lib/cloud/games/ludo-layout';
import { SEAT_COLOURS, SEAT_COLOUR_NAMES } from '@/lib/cloud/games/registry';
import { SecondaryButton } from '../../ui';
import { DiceBox } from './DiceBox';
import type { BoardProps } from './types';

const TINT = ['#FDE4E4', '#DCEAFE', '#DDF4E7', '#FCEFC2'];
const STARS = new Set(SAFE_TRACK_INDEXES.filter((i) => i % 13 === 8));

function where(progress: number): string {
  if (progress === IN_YARD) return 'in its yard';
  if (progress === HOME) return 'home';
  if (progress > 50) return `in its home column, step ${progress - 50} of 5`;
  return `${progress} squares from its start`;
}

export function LudoBoard({ state, seat, names, outcome, canAct, busy, act, roll }: BoardProps<LudoState>) {
  const players = state.players;
  const colours = Array.from({ length: players }, (_, s) => colourOf(players, s));
  const myColour = colours[seat];
  const choosing = canAct && state.phase === 'move' && state.roll !== null;
  const legal = choosing ? legalTokens(state.tokens[seat], state.roll!) : [];
  const last = state.last;

  let hint = canAct ? (choosing ? 'Choose a token to move.' : 'It is your turn. Roll the dice.') : outcome.done ? 'The game is over.' : 'Wait for your turn.';
  if (last && last.kind !== 'move') {
    hint = `${names[last.seat]} rolled ${last.v}${last.kind === 'pass' ? (last.reason === 'three_sixes' ? ': three sixes in a row, so the turn passes' : ': no token could move') : ''}. ${canAct ? (choosing ? 'Choose a token to move.' : 'Your turn.') : ''}`;
  } else if (last && last.kind === 'move') {
    hint = `${names[last.seat]} moved token ${(last.token ?? 0) + 1}${last.captured ? ` and sent ${last.captured} back to the yard` : ''}.${canAct ? ' Your turn.' : ''}`;
  }

  // tokens sharing a spot fan out sideways so each can be seen
  const placed: { s: number; t: number; x: number; y: number; progress: number }[] = [];
  const seen = new Map<string, number>();
  state.tokens.forEach((row, s) => row.forEach((progress, t) => {
    if (state.gone[s]) return; // someone who has left has no tokens on the board
    const p = tokenPoint(colours[s], progress, t);
    const k = `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    placed.push({ s, t, progress, x: p.x + (progress === IN_YARD || progress === HOME ? 0 : n * 0.2), y: p.y });
  }));

  return (
    <div className="space-y-3">
      <svg viewBox="0 0 15 15" role="group" aria-label="Ludo board" className="mx-auto h-auto w-full max-w-[560px] rounded-2xl border-2 border-pop-ink bg-[#FFF9EC] dark:border-black">
        {[[0, 0], [9, 0], [9, 9], [0, 9]].map(([x, y], c) => (
          <g key={c} aria-hidden="true" opacity={colours.includes(c) ? 1 : 0.35}>
            <rect x={x} y={y} width="6" height="6" fill={SEAT_COLOURS[c]} />
            <rect x={x + 0.7} y={y + 0.7} width="4.6" height="4.6" rx="0.6" fill="#fff" />
            {YARD_SPOTS[c].map(([sx, sy], i) => <circle key={i} cx={sx} cy={sy} r="0.55" fill={TINT[c]} stroke={SEAT_COLOURS[c]} strokeWidth="0.1" />)}
          </g>
        ))}
        {TRACK_CELLS.map(([c, r], i) => (
          <g key={i} aria-hidden="true">
            <rect x={c} y={r} width="1" height="1" fill={i % 13 === 0 ? SEAT_COLOURS[i / 13] : '#fff'} stroke="#CDBD99" strokeWidth="0.06" />
            {STARS.has(i) && <text x={c + 0.5} y={r + 0.74} textAnchor="middle" fontSize="0.75" fill="#B08900">★</text>}
          </g>
        ))}
        {HOME_COLUMNS.map((cells, colour) => cells.map(([c, r], i) => (
          <rect key={`${colour}-${i}`} x={c} y={r} width="1" height="1" fill={TINT[colour]} stroke={SEAT_COLOURS[colour]} strokeWidth="0.06" aria-hidden="true" />
        )))}
        <g aria-hidden="true">
          <polygon points="6,6 6,9 7.5,7.5" fill={SEAT_COLOURS[0]} />
          <polygon points="6,6 9,6 7.5,7.5" fill={SEAT_COLOURS[1]} />
          <polygon points="9,6 9,9 7.5,7.5" fill={SEAT_COLOURS[2]} />
          <polygon points="6,9 9,9 7.5,7.5" fill={SEAT_COLOURS[3]} />
        </g>
        {placed.map(({ s, t, x, y, progress }) => {
          const mine = s === seat;
          const isLegal = mine && legal.includes(t);
          const colour = colours[s];
          const label = `${SEAT_COLOUR_NAMES[colour]} token ${t + 1} of ${names[s]}, ${where(progress)}${isLegal ? ', can move' : ''}`;
          return (
            <g
              key={`${s}-${t}`}
              role={isLegal ? 'button' : 'img'}
              tabIndex={isLegal ? 0 : undefined}
              aria-label={label}
              onClick={isLegal ? () => act('move', { token: t }) : undefined}
              onKeyDown={isLegal ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act('move', { token: t }); } } : undefined}
              style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 500ms ease', cursor: isLegal ? 'pointer' : 'default', outline: 'none' }}
              opacity={state.out[s] ? 0.3 : 1}
            >
              {isLegal && <circle r="0.62" fill="none" stroke="#111" strokeWidth="0.1" strokeDasharray="0.2 0.15" className="soft-pulse" />}
              <circle r="0.42" fill={SEAT_COLOURS[colour]} stroke="#111" strokeWidth="0.09" />
              <text y="0.15" textAnchor="middle" fontSize="0.5" fontWeight="800" fill="#fff" pointerEvents="none">{t + 1}</text>
            </g>
          );
        })}
      </svg>

      <ul className="flex flex-wrap gap-2 text-[12.5px] font-bold" aria-label="Tokens home">
        {state.tokens.map((row, s) => (
          <li key={s} className="flex items-center gap-1.5 rounded-full border-2 border-border-strong bg-canvas px-2.5 py-1">
            <span className="h-3 w-3 rounded-full border border-pop-ink" style={{ background: SEAT_COLOURS[colours[s]] }} aria-hidden="true" />
            {names[s]}: {state.gone[s] ? 'has left the game' : `${row.filter((p) => p === HOME).length} of 4 home`}{state.out[s] && !state.gone[s] ? ' (resigned)' : ''}
          </li>
        ))}
      </ul>

      {/* the die keeps showing the last roll, also after the token has moved (a move's v is the roll it used) */}
      <DiceBox value={last ? last.v : null} canRoll={canAct && state.phase === 'roll' && !outcome.done} busy={busy} onRoll={roll} hint={hint} />

      {choosing && (
        <div role="group" aria-label="Choose a token to move" className="flex flex-wrap gap-2">
          {legal.map((t) => (
            <SecondaryButton key={t} disabled={busy} onClick={() => act('move', { token: t })}>
              Move token {t + 1}<span className="font-semibold text-text-muted">{state.tokens[seat][t] === IN_YARD ? ' (leave the yard)' : ` (${where(state.tokens[seat][t])})`}</span>
            </SecondaryButton>
          ))}
        </div>
      )}
      <p className="text-[12px] text-text-muted">You are {SEAT_COLOUR_NAMES[myColour]}.</p>
    </div>
  );
}
