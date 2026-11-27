'use client';

import React, { useEffect, useRef, useState } from 'react';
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

/**
 * A die. While `rolling` it tumbles and flickers through faces; when the real value arrives it lands with a small bounce.
 * The landing also plays when someone else rolls. Motion is switched off for people who ask for less (globals.css).
 */
export function Die({ value, rolling = false, size = 56 }: { value: number | null; rolling?: boolean; size?: number }) {
  const [face, setFace] = useState<number | null>(value);
  const [landing, setLanding] = useState(0);
  const wasRolling = useRef(rolling);
  const wasValue = useRef(value);

  useEffect(() => {
    const landed = !rolling && (value !== wasValue.current || wasRolling.current);
    wasRolling.current = rolling;
    wasValue.current = value;
    if (rolling) {
      const id = window.setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 80);
      return () => window.clearInterval(id);
    }
    if (landed) {
      setFace(value);
      setLanding((n) => n + 1); // a new key below: the face is drawn again, so the landing animation plays
    }
    return undefined;
  }, [rolling, value]);

  const motion = rolling ? 'dice-tumble' : landing > 0 ? 'dice-land' : '';
  return (
    <div role="img" aria-label={value === null ? 'Die: not rolled yet' : `Die: ${value}`} className="relative shrink-0 rounded-xl border-2 border-pop-ink bg-white shadow-toon-sm dark:border-black" style={{ width: size, height: size }}>
      {face !== null && (
        <div key={landing} className={`absolute inset-0 ${motion}`}>
          {PIPS[face].map(([c, r], i) => (
            <span key={i} className="absolute rounded-full bg-pop-ink" style={{ width: size * 0.15, height: size * 0.15, left: `${14 + c * 29}%`, top: `${14 + r * 29}%` }} aria-hidden="true" />
          ))}
        </div>
      )}
    </div>
  );
}

/** The die and the button that asks the server to roll it. */
export function DiceBox({ value, canRoll, busy, onRoll, hint }: { value: number | null; canRoll: boolean; busy: boolean; onRoll: () => void; hint: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border-2 border-pop-ink bg-surface p-3 shadow-toon-sm dark:border-black">
      <Die value={value} rolling={busy} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <PrimaryButton disabled={!canRoll || busy} busy={busy} onClick={onRoll}><Dices className="h-4 w-4" aria-hidden="true" /> Roll the dice</PrimaryButton>
        <p className="text-[12.5px] font-semibold text-text-secondary" aria-live="polite">{hint}</p>
      </div>
    </div>
  );
}
