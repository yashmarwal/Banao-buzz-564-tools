'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkTripDraft, trips, type MyTrip } from '@/lib/cloud/trips';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { useAuth } from '@/context/AuthContext';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, CountedField, ErrorNotice, Panel, PrimaryButton, daysLeft } from '../ui';
import { FIELD, Problem, prettyDate, tripLink } from './shared';

export function TripsDashboard() {
  return (
    <CloudShell title="Trip planner" subtitle={`Plan a trip together: a plan for each day, a packing list and who owes whom. Up to ${L.trip_members} people join by link. A trip is deleted ${L.trip_days_keep} days after its last change.`} back={{ href: '/share', label: 'Share & Play' }}>
      <CloudGate><Inner /></CloudGate>
    </CloudShell>
  );
}

function Inner() {
  const { data, error, loading, reload } = useCloudQuery(trips.mine, []);
  const [building, setBuilding] = useState(false);

  if (loading) return <div className="skeleton h-40 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading your trips" />;
  if (error && !data) return <ErrorNotice error={error} onRetry={reload} />;
  const mine = data ?? [];
  const made = mine.filter((t) => t.is_owner).length;
  const full = made >= L.trips_total;

  return (
    <div className="max-w-2xl space-y-5 [overflow-wrap:anywhere]">
      {building ? (
        <NewTrip onCancel={() => setBuilding(false)} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <PrimaryButton disabled={full} onClick={() => setBuilding(true)}><Plus className="h-4 w-4" aria-hidden="true" /> Plan a trip</PrimaryButton>
          <span className="text-[12px] font-semibold text-text-muted">{made} of {L.trips_total} trips you made{full ? ' (delete one to plan another)' : ''}</span>
        </div>
      )}
      {mine.length === 0 && !building && <p className="text-sm text-text-secondary">No trips yet. Plan one, then send the link to the people coming along.</p>}
      <ul className="space-y-4" aria-label="Your trips">
        {mine.map((t) => <TripRow key={t.code} trip={t} />)}
      </ul>
    </div>
  );
}

function TripRow({ trip }: { trip: MyTrip }) {
  return (
    <li>
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto min-w-0 break-words font-display text-base font-extrabold">{trip.title}</h2>
          <Badge tone={trip.is_owner ? 'mint' : 'plain'}>{trip.is_owner ? 'You made this' : 'You joined'}</Badge>
          <Badge>{trip.days} {trip.days === 1 ? 'day' : 'days'}</Badge>
          <Badge>{trip.members} {trip.members === 1 ? 'person' : 'people'}</Badge>
          <Badge>Deleted in {daysLeft(trip.expires_at)} days</Badge>
        </div>
        {(trip.destination || trip.start_date) && (
          <p className="break-words text-[13px] text-text-secondary">{[trip.destination, trip.start_date ? `from ${prettyDate(trip.start_date)}` : ''].filter(Boolean).join(' · ')}</p>
        )}
        <CopyLink url={tripLink(trip.code)} label="Copy invite link" />
        <Link href={`/t/${trip.code}`} className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">Open the trip</Link>
      </Panel>
    </li>
  );
}

function NewTrip({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [start, setStart] = useState('');
  const [days, setDays] = useState(3);
  const [currency, setCurrency] = useState('₹');
  const [name, setName] = useState(user?.displayName ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const checked = checkTripDraft({ title, destination, start, days, currency, name });
    if (!checked.ok) { setProblem(checked.message); return; }
    setProblem(null);
    setBusy(true);
    try {
      const { code } = await trips.create(checked.value);
      router.push(`/t/${code}`);
    } catch (err) {
      setError(toCloudError(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Panel className="space-y-4">
        <h2 className="font-display text-lg font-extrabold">Plan a trip</h2>
        <CountedField id="trip-title" label="Trip title" value={title} onChange={setTitle} max={L.trip_title_chars} placeholder="Goa with the gang" />
        <CountedField id="trip-destination" label="Where to? (optional)" value={destination} onChange={setDestination} max={L.trip_destination_chars} />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="trip-start" className="block text-[13px] font-bold">First day (optional)</label>
            <input id="trip-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} className={FIELD} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-days" className="block text-[13px] font-bold">How many days?</label>
            <select id="trip-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className={FIELD}>
              {Array.from({ length: L.trip_days_max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'day' : 'days'}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-currency" className="block text-[13px] font-bold">Money in</label>
            <input id="trip-currency" type="text" value={currency} maxLength={L.trip_currency_chars} onChange={(e) => setCurrency(e.target.value)} className={FIELD} />
          </div>
        </div>
        <CountedField id="trip-name" label="Your name on this trip" value={name} onChange={setName} max={L.trip_name_chars} hint="The others will see this" />
        <Problem message={problem} />
        <ErrorNotice error={error} />
        <div className="flex flex-wrap gap-3">
          <PrimaryButton type="submit" busy={busy}>Create the trip</PrimaryButton>
          <button type="button" onClick={onCancel} className="min-h-[44px] rounded-xl border-2 border-pop-ink bg-surface px-4 text-[13px] font-extrabold dark:border-black">Cancel</button>
        </div>
      </Panel>
    </form>
  );
}
