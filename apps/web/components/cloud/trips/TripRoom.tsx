'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { FileText, LogIn } from 'lucide-react';
import { tripPlanPdf } from '@banao/tool-engines';
import { saveFile } from '@/lib/tool/saveFile';
import { tripPlanData } from '@/lib/cloud/trip-report';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { isFull, trips, type TripFull, type TripPeek } from '@/lib/cloud/trips';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { useAuth } from '@/context/AuthContext';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton, daysLeft } from '../ui';
import { prettyDate, useAct } from './shared';
import { PlanTab } from './PlanTab';
import { PackingTab } from './PackingTab';
import { ExpensesTab } from './ExpensesTab';
import { PeopleTab } from './PeopleTab';

/** The whole plan as a PDF: itinerary, packing list and money, built from what the trip holds right now. */
async function downloadPlan(trip: TripFull) {
  const bytes = await tripPlanPdf(tripPlanData(trip));
  const name = trip.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'trip';
  saveFile({ filename: `${name}-plan.pdf`, mimeType: 'application/pdf', content: bytes });
}

export function TripRoom() {
  const { code } = useParams<{ code: string }>();
  return (
    <CloudShell title="Trip" back={{ href: '/share/trips', label: 'Your trips' }}>
      <CloudGate><Inner code={code} /></CloudGate>
    </CloudShell>
  );
}

const TABS = [
  { id: 'plan', label: 'Plan' },
  { id: 'packing', label: 'Packing' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'people', label: 'People' }
] as const;
type TabId = (typeof TABS)[number]['id'];

function Inner({ code }: { code: string }) {
  // The last full copy we have. Asking again with its version costs almost nothing when nobody changed anything.
  const last = useRef<TripFull | null>(null);
  useEffect(() => { last.current = null; }, [code]);
  const { data, error, loading, reload, setData } = useCloudQuery<TripFull | TripPeek>(async () => {
    const r = await trips.get(code, last.current?.version ?? null);
    if ('unchanged' in r) return last.current as TripFull;
    last.current = isFull(r) ? r : null;
    return r;
  }, [code], { pollMs: 4000 });

  if (loading) return <div className="skeleton h-48 max-w-3xl rounded-2xl" aria-busy="true" aria-label="Loading the trip" />;
  if (error && !data) return <div className="max-w-xl"><ErrorNotice error={error} onRetry={reload} /></div>;
  if (!data) return null;
  if (!isFull(data)) {
    return <JoinTrip code={code} peek={data} onJoined={(t) => { last.current = t; setData(t); }} />;
  }
  return <Room trip={data} reload={reload} refreshError={error} />;
}

function JoinTrip({ code, peek, onJoined }: { code: string; peek: TripPeek; onJoined: (t: TripFull) => void }) {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { onJoined(await trips.join(code, name.trim())); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={join} className="max-w-xl [overflow-wrap:anywhere]">
      <Panel className="space-y-4">
        <div>
          <h2 className="break-words font-display text-xl font-extrabold">Join the trip: {peek.title}</h2>
          <p className="mt-1 break-words text-sm text-text-secondary">
            {[peek.destination, `${peek.days} ${peek.days === 1 ? 'day' : 'days'}`, `${peek.member_count} ${peek.member_count === 1 ? 'person' : 'people'} so far`].filter(Boolean).join(' · ')}
          </p>
        </div>
        {peek.full ? (
          <p role="status" className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] px-3.5 py-3 text-[13px] font-bold">This trip already has {L.trip_members} people, so nobody else can join.</p>
        ) : (
          <>
            <CountedField id="join-trip-name" label="Your name on this trip" value={name} onChange={setName} max={L.trip_name_chars} hint="The others will see this" />
            <ErrorNotice error={error} />
            <PrimaryButton type="submit" busy={busy} disabled={name.trim() === ''}><LogIn className="h-4 w-4" aria-hidden="true" /> Join the trip</PrimaryButton>
          </>
        )}
      </Panel>
    </form>
  );
}

function Room({ trip, reload, refreshError }: { trip: TripFull; reload: () => Promise<void>; refreshError: CloudError | null }) {
  const [tab, setTab] = useState<TabId>('plan');
  const act = useAct(reload);
  const subtitle = [trip.destination, trip.start_date ? `from ${prettyDate(trip.start_date)}` : ''].filter(Boolean).join(' · ');

  const onKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const target = TABS[(next + TABS.length) % TABS.length].id;
    setTab(target);
    requestAnimationFrame(() => document.getElementById(`trip-tab-${target}`)?.focus());
  };

  return (
    <div className="max-w-3xl space-y-4 [overflow-wrap:anywhere]">
      <div className="space-y-2">
        <h2 className="break-words font-display text-2xl font-extrabold">{trip.title}</h2>
        {subtitle && <p className="break-words text-sm text-text-secondary">{subtitle}</p>}
        <div className="flex flex-wrap gap-2">
          <Badge>{trip.days} {trip.days === 1 ? 'day' : 'days'}</Badge>
          <Badge>{trip.members.length} {trip.members.length === 1 ? 'person' : 'people'}</Badge>
          <Badge>Deleted in {daysLeft(trip.expires_at)} days if nobody changes it</Badge>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <SecondaryButton onClick={() => void downloadPlan(trip)}><FileText className="h-4 w-4" aria-hidden="true" /> Download the plan as PDF</SecondaryButton>
        </div>
      </div>

      {refreshError && <ErrorNotice error={refreshError} onRetry={reload} />}

      <div role="tablist" aria-label="Trip sections" onKeyDown={onKey} className="grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-pop-ink bg-surface p-1.5 dark:border-black">
        {TABS.map((t) => (
          <button
            key={t.id} id={`trip-tab-${t.id}`} role="tab" type="button" aria-selected={tab === t.id} aria-controls={`trip-panel-${t.id}`} tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] rounded-xl px-1 text-[13px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${tab === t.id ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary hover:bg-canvas'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id={`trip-panel-${tab}`} role="tabpanel" aria-labelledby={`trip-tab-${tab}`} className="space-y-4">
        <ErrorNotice error={act.error} />
        {tab === 'plan' && <PlanTab trip={trip} act={act} />}
        {tab === 'packing' && <PackingTab trip={trip} act={act} />}
        {tab === 'expenses' && <ExpensesTab trip={trip} act={act} />}
        {tab === 'people' && <PeopleTab trip={trip} act={act} />}
      </div>
    </div>
  );
}
