'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { trips, type TripFull } from '@/lib/cloud/trips';
import { CountedField, Panel, PrimaryButton } from '../ui';
import { Problem, type Act } from './shared';

export function PackingTab({ trip, act }: { trip: TripFull; act: Act }) {
  const [label, setLabel] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  // A tick shows at once and is then confirmed by the server; if the server refuses, the box goes back and says why.
  const [pending, setPending] = useState<Record<number, boolean>>({});
  const isDone = (p: { id: number; done: boolean }) => pending[p.id] ?? p.done;
  const packed = trip.packing.filter(isDone).length;
  const full = trip.packing.length >= L.trip_packing;

  const tick = async (id: number, done: boolean) => {
    setPending((s) => ({ ...s, [id]: done }));
    await act.run(() => trips.setPacked(trip.code, id, done));
    setPending((s) => { const { [id]: _gone, ...rest } = s; return rest; });
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = label.trim();
    if (text === '' || [...text].length > L.trip_label_chars) { setProblem(`Write what to pack, up to ${L.trip_label_chars} characters.`); return; }
    setProblem(null);
    if (await act.run(() => trips.addPacking(trip.code, text))) setLabel('');
  };

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-display text-base font-extrabold">Packing list</h3>
        <span className="text-[12px] font-semibold text-text-muted" aria-live="polite">{packed} of {trip.packing.length} packed · up to {L.trip_packing} things</span>
      </div>
      {trip.packing.length === 0 && <p className="text-[13px] text-text-secondary">Nothing on the list yet. Anyone on the trip can add and tick things.</p>}
      <ul className="space-y-2" aria-label="Things to pack">
        {trip.packing.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-xl border-2 border-border-strong bg-canvas pl-3">
            <label className="flex min-h-[48px] min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm font-bold">
              <input type="checkbox" checked={isDone(p)} onChange={(e) => void tick(p.id, e.target.checked)} className="h-5 w-5 shrink-0" />
              <span className={`min-w-0 break-words ${isDone(p) ? 'text-text-muted line-through' : ''}`}>{p.label}</span>
            </label>
            <button type="button" aria-label={`Remove ${p.label}`} disabled={act.busy} onClick={() => void act.run(() => trips.deletePacking(trip.code, p.id))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-pop-coral hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} noValidate className="space-y-3">
        <CountedField id="packing-label" label="Add something to pack" value={label} onChange={setLabel} max={L.trip_label_chars} placeholder="Sunscreen" />
        <Problem message={problem} />
        <PrimaryButton type="submit" busy={act.busy} disabled={full}>{full ? 'The list is full' : 'Add to the list'}</PrimaryButton>
      </form>
    </Panel>
  );
}
