'use client';

import React, { useEffect, useState } from 'react';

interface DiceData { rolls: number[]; kept: boolean[]; sides: number; modifier: number; total: number; expression: string }

const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
};

function Die({ value, sides, dim }: { value: number; sides: number; dim: boolean }) {
  return (
    <div
      className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-pop-ink bg-white text-pop-ink shadow-toon-sm dark:border-black ${dim ? 'opacity-35' : ''}`}
      aria-label={`${value}${dim ? ', dropped' : ''}`}
    >
      {sides === 6 && value <= 6 ? (
        <div className="grid h-11 w-11 grid-cols-3 grid-rows-3 place-items-center">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-full ${PIPS[value].includes(i) ? 'bg-pop-ink' : ''}`} />
          ))}
        </div>
      ) : (
        <span className="font-display text-2xl font-extrabold tabular-nums">{value}</span>
      )}
    </div>
  );
}

/** The dice tumble for a moment, then settle on the real roll. */
export function DiceViewer({ data }: { data: DiceData }) {
  const [shown, setShown] = useState<number[] | null>(null); // null = showing the real roll
  const rollKey = `${data.expression}:${data.rolls.join(',')}`;

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(null); return; }
    const start = Date.now();
    const id = setInterval(() => {
      if (Date.now() - start > 700) { setShown(null); clearInterval(id); return; }
      setShown(data.rolls.map(() => Math.floor(Math.random() * data.sides) + 1));
    }, 70);
    return () => clearInterval(id);
  }, [rollKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const tumbling = shown !== null;
  const values = shown ?? data.rolls;
  return (
    <div className="toon space-y-4 rounded-2xl bg-surface p-5 text-center sm:p-7" data-testid="dice">
      <div className="flex flex-wrap items-center justify-center gap-3" aria-hidden={tumbling}>
        {values.map((v, i) => (
          <div key={i} className={tumbling ? 'animate-pulse' : ''}>
            <Die value={v} sides={data.sides} dim={!tumbling && !data.kept[i]} />
          </div>
        ))}
        {data.modifier !== 0 && (
          <span className="font-display text-2xl font-extrabold text-text-primary">{data.modifier > 0 ? '+' : '−'} {Math.abs(data.modifier)}</span>
        )}
      </div>
      <p role="status" aria-live="polite" className="font-display text-4xl font-extrabold text-text-primary" data-testid="dice-total">
        {tumbling ? '…' : data.total}
      </p>
      <p className="text-xs font-semibold text-text-muted">{data.expression}</p>
    </div>
  );
}
