'use client';

import React from 'react';
import { Dices } from 'lucide-react';
import { PrimaryButton } from '../../ui';

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
};

/** A die showing a number, with the number also written out for screen readers. */
export function Die({ value, size = 56 }: { value: number | null; size?: number }) {
  return (
    <div role="img" aria-label={value === null ? 'Die: not rolled yet' : `Die: ${value}`} className="relative shrink-0 rounded-xl border-2 border-pop-ink bg-white shadow-toon-sm dark:border-black" style={{ width: size, height: size }}>
      {value !== null && PIPS[value].map(([c, r], i) => (
        <span key={i} className="absolute rounded-full bg-pop-ink" style={{ width: size * 0.15, height: size * 0.15, left: `${14 + c * 29}%`, top: `${14 + r * 29}%` }} aria-hidden="true" />
      ))}
    </div>
  );
}

/** The die and the button that asks the server to roll it. */
export function DiceBox({ value, canRoll, busy, onRoll, hint }: { value: number | null; canRoll: boolean; busy: boolean; onRoll: () => void; hint: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border-2 border-pop-ink bg-surface p-3 shadow-toon-sm dark:border-black">
      <Die value={value} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <PrimaryButton disabled={!canRoll || busy} busy={busy} onClick={onRoll}><Dices className="h-4 w-4" aria-hidden="true" /> Roll the dice</PrimaryButton>
        <p className="text-[12.5px] font-semibold text-text-secondary" aria-live="polite">{hint}</p>
      </div>
    </div>
  );
}
