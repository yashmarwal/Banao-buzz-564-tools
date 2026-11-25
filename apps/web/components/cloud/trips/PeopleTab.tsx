'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkTripDraft, trips, type TripFull } from '@/lib/cloud/trips';
import { Badge, CopyLink, CountedField, Panel, PrimaryButton, SecondaryButton } from '../ui';
import { FIELD, Problem, tripLink, type Act } from './shared';

export function PeopleTab({ trip, act }: { trip: TripFull; act: Act }) {
  return (
    <div className="space-y-4">
      <Panel className="space-y-3">
        <h3 className="font-display text-base font-extrabold">Who is coming <span className="text-[12px] font-semibold text-text-muted">{trip.members.length} of {L.trip_members}</span></h3>
        <ul className="flex flex-wrap gap-2" aria-label="People on this trip">
          {trip.members.map((m) => (
            <li key={m.member}>
              <Badge tone={m.member === trip.my_member ? 'mint' : 'plain'}>{m.name}{m.member === trip.my_member ? ' (you)' : ''}</Badge>
            </li>
          ))}
        </ul>
        {trip.members.length < L.trip_members ? (
          <>
            <p className="text-[13px] text-text-secondary">Send this link to the people coming along. They sign in, pick a name and are in.</p>
            <CopyLink url={tripLink(trip.code)} label="Copy invite link" />
          </>
        ) : (
          <p className="text-[13px] font-semibold text-text-secondary">The trip is full ({L.trip_members} people).</p>
        )}
      </Panel>
      {trip.is_owner && <EditDetails trip={trip} act={act} />}
      <Leave trip={trip} act={act} />
    </div>
  );
}

function EditDetails({ trip, act }: { trip: TripFull; act: Act }) {
  const [title, setTitle] = useState(trip.title);
  const [destination, setDestination] = useState(trip.destination);
  const [start, setStart] = useState(trip.start_date ?? '');
  const [days, setDays] = useState(trip.days);
  const [currency, setCurrency] = useState(trip.currency);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const checked = checkTripDraft({ title, destination, start, days, currency, name: 'x' });
    if (!checked.ok) { setProblem(checked.message); return; }
    setProblem(null);
    const v = checked.value;
    if (await act.run(() => trips.update(trip.code, { title: v.title, destination: v.destination, start_date: v.start ?? '', days: v.days, currency: v.currency }))) setSaved(true);
  };

  return (
    <form onSubmit={save} noValidate>
      <Panel className="space-y-3">
        <h3 className="font-display text-base font-extrabold">Trip details</h3>
        <p className="text-[13px] text-text-secondary">Only you, the person who made the trip, can change these.</p>
        <CountedField id="edit-title" label="Trip title" value={title} onChange={(v) => { setTitle(v); setSaved(false); }} max={L.trip_title_chars} />
        <CountedField id="edit-destination" label="Where to? (optional)" value={destination} onChange={(v) => { setDestination(v); setSaved(false); }} max={L.trip_destination_chars} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="edit-start" className="block text-[13px] font-bold">First day (optional)</label>
            <input id="edit-start" type="date" value={start} onChange={(e) => { setStart(e.target.value); setSaved(false); }} className={FIELD} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="edit-days" className="block text-[13px] font-bold">How many days?</label>
            <select id="edit-days" value={days} onChange={(e) => { setDays(Number(e.target.value)); setSaved(false); }} className={FIELD}>
              {Array.from({ length: L.trip_days_max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'day' : 'days'}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="edit-currency" className="block text-[13px] font-bold">Money in</label>
            <input id="edit-currency" type="text" value={currency} maxLength={L.trip_currency_chars} onChange={(e) => { setCurrency(e.target.value); setSaved(false); }} className={FIELD} />
          </div>
        </div>
        <Problem message={problem} />
        <div className="flex flex-wrap items-center gap-3">
          <PrimaryButton type="submit" busy={act.busy}>Save the details</PrimaryButton>
          {saved && <span role="status" className="text-[13px] font-bold text-emerald-700 dark:text-emerald-400">Saved</span>}
        </div>
      </Panel>
    </form>
  );
}

function Leave({ trip, act }: { trip: TripFull; act: Act }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const owner = trip.is_owner;
  const go = async () => {
    // No refresh afterwards: the trip is gone for this person, so asking for it again would only show an error.
    const ok = await act.run(() => (owner ? trips.remove(trip.code) : trips.leave(trip.code)), false);
    if (ok) router.push('/share/trips');
    else setConfirming(false);
  };
  return (
    <Panel tone="coral" className="space-y-3">
      <h3 className="font-display text-base font-extrabold">{owner ? 'Delete this trip' : 'Leave this trip'}</h3>
      {confirming ? (
        <div role="alertdialog" aria-label={owner ? 'Delete the trip' : 'Leave the trip'} className="space-y-3">
          <p className="text-[13px] font-bold">
            {owner ? `Delete “${trip.title}” for everyone, with its plans, packing list and expenses? This cannot be undone.` : `Leave “${trip.title}”? You can join again with the link while it is not full.`}
          </p>
          <div className="flex flex-wrap gap-3">
            <SecondaryButton danger disabled={act.busy} onClick={() => void go()}>{owner ? 'Yes, delete it' : 'Yes, leave'}</SecondaryButton>
            <SecondaryButton onClick={() => setConfirming(false)}>{owner ? 'Keep it' : 'Stay'}</SecondaryButton>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[13px]">{owner ? 'This removes the trip for everyone. It is also deleted by itself when nobody has changed it for a long time.' : 'You will no longer see this trip. If you paid for something, or share an expense, ask for it to be deleted first.'}</p>
          <SecondaryButton danger onClick={() => setConfirming(true)}>{owner ? 'Delete the trip' : 'Leave the trip'}</SecondaryButton>
        </>
      )}
    </Panel>
  );
}
