'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkItemDraft, trips, type TripFull, type TripItem } from '@/lib/cloud/trips';
import { CountedField, Panel, PrimaryButton, SecondaryButton } from '../ui';
import { FIELD, Problem, dayTitle, type Act } from './shared';

export function PlanTab({ trip, act }: { trip: TripFull; act: Act }) {
  // Which form is open: a new plan on a day, or an existing plan being changed. Only one at a time.
  const [open, setOpen] = useState<{ day: number; id: number | null } | null>(null);

  return (
    <div className="space-y-4">
      {Array.from({ length: trip.days }, (_, i) => i + 1).map((day) => {
        const items = trip.items.filter((it) => it.day === day);
        const adding = open?.day === day && open.id === null;
        return (
          <Panel key={day} role="group" className="space-y-3" aria-label={dayTitle(trip.start_date, day)}>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto font-display text-base font-extrabold">{dayTitle(trip.start_date, day)}</h3>
              <span className="text-[12px] font-semibold text-text-muted">{items.length} of {L.trip_items_per_day}</span>
            </div>
            {items.length === 0 && !adding && <p className="text-[13px] text-text-secondary">Nothing planned yet.</p>}
            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id}>
                  {open?.id === it.id ? (
                    <ItemForm trip={trip} act={act} day={day} item={it} onDone={() => setOpen(null)} />
                  ) : (
                    <ItemRow item={it} act={act} trip={trip} onEdit={() => setOpen({ day, id: it.id })} />
                  )}
                </li>
              ))}
            </ul>
            {adding ? (
              <ItemForm trip={trip} act={act} day={day} item={null} onDone={() => setOpen(null)} />
            ) : (
              <SecondaryButton disabled={items.length >= L.trip_items_per_day} onClick={() => setOpen({ day, id: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add a plan for day {day}
              </SecondaryButton>
            )}
          </Panel>
        );
      })}
    </div>
  );
}

function ItemRow({ item, trip, act, onEdit }: { item: TripItem; trip: TripFull; act: Act; onEdit: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border-2 border-border-strong bg-canvas p-3">
      <span className="w-14 shrink-0 pt-0.5 text-[13px] font-extrabold tabular-nums text-text-secondary">{item.time || 'Any time'}</span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-bold">{item.what}</p>
        {item.place && <p className="break-words text-[13px] text-text-secondary">{item.place}</p>}
        {item.note && <p className="mt-1 whitespace-pre-wrap break-words text-[12.5px] text-text-muted">{item.note}</p>}
      </div>
      <div className="flex shrink-0 gap-1">
        <button type="button" aria-label={`Change ${item.what}`} onClick={onEdit} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" aria-label={`Delete ${item.what}`} disabled={act.busy} onClick={() => void act.run(() => trips.deleteItem(trip.code, item.id))} className="flex h-11 w-11 items-center justify-center rounded-lg text-pop-coral hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
      </div>
    </div>
  );
}

function ItemForm({ trip, act, day: startDay, item, onDone }: { trip: TripFull; act: Act; day: number; item: TripItem | null; onDone: () => void }) {
  const [day, setDay] = useState(startDay);
  const [time, setTime] = useState(item?.time ?? '');
  const [what, setWhat] = useState(item?.what ?? '');
  const [place, setPlace] = useState(item?.place ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = checkItemDraft({ day, time, what, place, note }, trip.days);
    if (!checked.ok) { setProblem(checked.message); return; }
    setProblem(null);
    const ok = await act.run(() => (item ? trips.updateItem(trip.code, item.id, checked.value) : trips.addItem(trip.code, checked.value)));
    if (ok) onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3 rounded-xl border-2 border-pop-ink bg-[#FFF8DC] p-3 text-pop-ink dark:border-black" aria-label={item ? `Change ${item.what}` : `New plan for day ${startDay}`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="plan-day" className="block text-[13px] font-bold">Day</label>
          <select id="plan-day" value={day} onChange={(e) => setDay(Number(e.target.value))} className={FIELD}>
            {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => <option key={d} value={d}>Day {d}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="plan-time" className="block text-[13px] font-bold">Time (optional)</label>
          <input id="plan-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={FIELD} />
        </div>
      </div>
      <CountedField id="plan-what" label="What are you doing?" value={what} onChange={setWhat} max={L.trip_what_chars} placeholder="Beach and lunch" />
      <CountedField id="plan-place" label="Where? (optional)" value={place} onChange={setPlace} max={L.trip_place_chars} />
      <CountedField id="plan-note" label="Note (optional)" value={note} onChange={setNote} max={L.trip_note_chars} multiline rows={2} />
      <Problem message={problem} />
      <div className="flex flex-wrap gap-3">
        <PrimaryButton type="submit" busy={act.busy}>{item ? 'Save the change' : 'Add to the plan'}</PrimaryButton>
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
      </div>
    </form>
  );
}
