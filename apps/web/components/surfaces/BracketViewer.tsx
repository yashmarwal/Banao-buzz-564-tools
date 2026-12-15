'use client';

import React from 'react';

interface Slot { seed?: number; name?: string; from?: string }
interface Round { name: string; matches: Array<{ a: Slot | null; b: Slot | null }> }

function Side({ slot, bye }: { slot: Slot | null; bye: boolean }) {
  const text = slot?.name ?? slot?.from ?? (bye ? 'BYE' : '');
  return (
    <div className={`flex items-center gap-2 px-2.5 py-1.5 text-[13px] ${slot?.name ? 'font-bold text-text-primary' : 'font-semibold text-text-muted italic'}`}>
      {slot?.seed ? <span className="w-5 shrink-0 text-[11px] font-extrabold text-accent">{slot.seed}</span> : <span className="w-5 shrink-0" />}
      <span className="truncate">{text}</span>
    </div>
  );
}

/** The bracket drawn as columns, one per round, the way it is pinned to a wall. Scrolls sideways on a phone. */
export function BracketViewer({ rounds }: { rounds: Round[] }) {
  if (!rounds.length) return null;
  return (
    <div className="toon overflow-x-auto rounded-2xl bg-surface p-4 sm:p-6" data-testid="bracket">
      <div className="flex min-w-max gap-6">
        {rounds.map((round, ri) => (
          <section key={round.name} className="flex w-52 shrink-0 flex-col" aria-label={round.name}>
            <h4 className="mb-3 text-center text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{round.name}</h4>
            <div className="flex flex-1 flex-col justify-around gap-3">
              {round.matches.map((m, mi) => (
                <div key={mi} className="overflow-hidden rounded-xl border-2 border-pop-ink bg-canvas dark:border-black">
                  <div className="border-b border-border-subtle bg-surface px-2.5 py-0.5 text-[10px] font-bold text-text-muted">Match {mi + 1}</div>
                  <Side slot={m.a} bye={ri === 0 && !m.a} />
                  <div className="border-t border-border-subtle" />
                  <Side slot={m.b} bye={ri === 0 && !m.b} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
