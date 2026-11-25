'use client';

import React from 'react';
import type { TicTacToeState } from '@/lib/cloud/games/tictactoe';
import { SEAT_COLOURS } from '@/lib/cloud/games/registry';
import type { BoardProps } from './types';

const MARKS = ['X', 'O'];

export function TicTacToeBoard({ state, seat, canAct, busy, act, outcome }: BoardProps<TicTacToeState>) {
  return (
    <div className="mx-auto w-full max-w-[360px]">
      <div role="group" aria-label="Tic-tac-toe board" className="grid grid-cols-3 gap-2.5">
        {state.board.map((value, cell) => {
          const row = Math.floor(cell / 3) + 1;
          const col = (cell % 3) + 1;
          const empty = value === null;
          const inLine = state.line?.includes(cell) ?? false;
          const label = `Row ${row}, column ${col}: ${empty ? 'empty' : MARKS[value!]}`;
          const playable = canAct && empty && !busy && !outcome.done;
          return (
            <button
              key={cell}
              type="button"
              aria-label={label}
              disabled={!playable}
              onClick={() => act('move', { cell })}
              className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-5xl font-extrabold shadow-toon-sm transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black sm:text-6xl ${
                inLine ? 'border-pop-ink bg-[#FFF3C4]' : state.last === cell ? 'border-pop-ink bg-surface ring-2 ring-accent' : 'border-pop-ink bg-surface'
              } ${playable ? 'cursor-pointer hover:-translate-y-0.5 hover:bg-[#FFFBEA]' : 'cursor-default'}`}
            >
              {value !== null && <span className={empty ? '' : 'pop-in'} style={{ color: SEAT_COLOURS[value] }} aria-hidden="true">{MARKS[value]}</span>}
              {empty && playable && <span className="text-3xl font-bold opacity-0 transition-opacity hover:opacity-20" aria-hidden="true" style={{ color: SEAT_COLOURS[seat] }}>{MARKS[seat]}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
