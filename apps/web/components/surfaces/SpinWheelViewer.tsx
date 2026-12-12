'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

const COLOURS = ['#FF6B4A', '#FFC93C', '#3DDC97', '#4DA3FF', '#B084F5', '#FF8FB1', '#2EC4B6', '#F4A261'];
const R = 96;
const SPIN_MS = 4200;

/** A point on the wheel, `deg` clockwise from the top. */
const at = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(rad), 100 - r * Math.cos(rad)] as const;
};

function fairIndex(n: number): number {
  // crypto, with the modulo bias thrown away, so every name has exactly the same chance
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % n;
}

export function SpinWheelViewer({ names }: { names: string[] }) {
  const [removeWinner, setRemoveWinner] = useState(false);
  const [removed, setRemoved] = useState<number[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<number | null>(null);

  const key = names.join('\n');
  useEffect(() => {
    setRemoved([]); setWinner(null); setHistory([]); setRotation(0); setSpinning(false);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [key]);

  const live = useMemo(() => names.map((name, id) => ({ name, id })).filter((e) => !removed.includes(e.id)), [names, removed]);
  const n = live.length;
  const slice = n > 0 ? 360 / n : 360;

  const finish = (index: number) => {
    const won = live[index];
    setSpinning(false);
    setWinner(won.name);
    setHistory((h) => [won.name, ...h]);
    if (removeWinner) setRemoved((r) => [...r, won.id]);
    pending.current = null;
  };

  const spin = () => {
    if (spinning || n < 2) return;
    const index = fairIndex(n);
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const centre = (index + 0.5) * slice;
    const target = Math.ceil(rotation / 360) * 360 + (reduce ? 0 : 360 * 5) - centre + 360;
    setWinner(null);
    setSpinning(true);
    setRotation(target);
    pending.current = index;
    timer.current = setTimeout(() => finish(index), reduce ? 0 : SPIN_MS);
  };

  const reset = () => { setRemoved([]); setWinner(null); setHistory([]); };
  const fontSize = Math.max(4.5, Math.min(11, 150 / Math.max(n, 6)));
  const showLabels = n <= 40;

  if (names.length < 2) {
    return (
      <p role="status" className="rounded-xl border-2 border-border-strong bg-canvas p-4 text-[14px] font-bold text-text-primary">
        Add at least two names on the left (one per line) and the wheel appears here.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4" data-testid="spin-wheel">
      <div className="relative w-full max-w-[340px]">
        <svg viewBox="0 0 200 200" role="img" aria-label={`Wheel with ${n} names`} className="block w-full overflow-visible">
          <g
            data-testid="wheel-disc"
            style={{
              transformOrigin: '100px 100px',
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.1, 1)` : 'none'
            }}
          >
            {n === 0 ? null : live.map((e, i) => {
              const a0 = i * slice;
              const a1 = (i + 1) * slice;
              const [x0, y0] = at(a0, R);
              const [x1, y1] = at(a1, R);
              const mid = (a0 + a1) / 2;
              return (
                <g key={e.id}>
                  <path d={`M100 100 L${x0} ${y0} A${R} ${R} 0 ${slice > 180 ? 1 : 0} 1 ${x1} ${y1} Z`} fill={COLOURS[i % COLOURS.length]} stroke="#1a1a2e" strokeWidth="0.8" />
                  {showLabels && (
                    <text
                      transform={`rotate(${mid - 90} 100 100)`}
                      x={100 + R - 6} y={100 + fontSize * 0.35}
                      textAnchor="end" fontSize={fontSize} fontWeight={800} fill="#1a1a2e"
                    >
                      {e.name.length > 14 ? `${e.name.slice(0, 13)}…` : e.name}
                    </text>
                  )}
                </g>
              );
            })}
            <circle cx="100" cy="100" r="9" fill="#fff" stroke="#1a1a2e" strokeWidth="1.5" />
          </g>
          <polygon points="100,12 89,-8 111,-8" fill="#1a1a2e" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>

      <button
        type="button"
        onClick={spin}
        disabled={spinning || n < 2}
        data-testid="spin-button"
        className="inline-flex min-h-12 min-w-40 items-center justify-center rounded-xl border-2 border-pop-ink bg-accent px-6 font-display text-[16px] font-extrabold text-white shadow-toon-sm disabled:opacity-60 dark:border-black"
      >
        {spinning ? 'Spinning…' : 'Spin'}
      </button>

      <p role="status" aria-live="polite" data-testid="wheel-winner" className="min-h-8 text-center font-display text-[20px] font-extrabold text-text-primary">
        {winner ? `🎉 ${winner}` : n < 2 ? 'Only one name left. Press "Start over".' : ''}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] font-bold text-text-primary">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="h-5 w-5" checked={removeWinner} onChange={(e) => setRemoveWinner(e.target.checked)} />
          Take the winner off the wheel
        </label>
        {(history.length > 0 || removed.length > 0) && (
          <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-border-strong px-3">
            <RotateCcw size={14} aria-hidden="true" /> Start over
          </button>
        )}
      </div>

      {history.length > 0 && (
        <p className="max-w-full text-center text-[13px] font-semibold text-text-muted">
          Winners so far: {history.join(' → ')}
        </p>
      )}
    </div>
  );
}
