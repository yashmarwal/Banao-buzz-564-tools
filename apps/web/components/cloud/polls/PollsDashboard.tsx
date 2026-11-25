'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { polls, type MyPoll } from '@/lib/cloud/polls';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, ErrorNotice, Panel, PrimaryButton, SecondaryButton, daysLeft } from '../ui';
import { PollBuilder } from './PollBuilder';

export function pollLink(id: string): string {
  return `${typeof window === 'undefined' ? '' : window.location.origin}/v/${id}`;
}

export function PollsDashboard() {
  return (
    <CloudShell title="Polls" subtitle={`Ask one question with up to ${L.poll_options_max} answers and share a link. People sign in to vote, one vote each. Results update by themselves.`} back={{ href: '/share', label: 'Share & Play' }}>
      <CloudGate><Inner /></CloudGate>
    </CloudShell>
  );
}

function Inner() {
  const { data, error, loading, reload } = useCloudQuery(polls.mine, []);
  const [building, setBuilding] = useState(false);
  const [justMade, setJustMade] = useState<string | null>(null);

  if (loading) return <div className="skeleton h-40 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading your polls" />;
  if (error && !data) return <ErrorNotice error={error} onRetry={reload} />;
  const mine = data ?? [];
  const full = mine.length >= L.polls_total;

  return (
    <div className="max-w-2xl space-y-5">
      {justMade && (
        <Panel tone="mint" role="status" className="space-y-3">
          <p className="font-extrabold">Your poll is ready. Share this link:</p>
          <CopyLink url={pollLink(justMade)} />
        </Panel>
      )}
      {building ? (
        <PollBuilder onCancel={() => setBuilding(false)} onCreated={(id) => { setBuilding(false); setJustMade(id); void reload(); }} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <PrimaryButton disabled={full} onClick={() => { setJustMade(null); setBuilding(true); }}><Plus className="h-4 w-4" aria-hidden="true" /> New poll</PrimaryButton>
          <span className="text-[12px] font-semibold text-text-muted">{mine.length} of {L.polls_total} polls{full ? ' (delete one to make another)' : ''}</span>
        </div>
      )}
      {mine.length === 0 && !building && <p className="text-sm text-text-secondary">You have no polls yet. Make one, then share its link.</p>}
      <ul className="space-y-4" aria-label="Your polls">
        {mine.map((p) => <PollRow key={p.id} poll={p} onChanged={reload} />)}
      </ul>
    </div>
  );
}

function PollRow({ poll, onChanged }: { poll: MyPoll; onChanged: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try { await action(); await onChanged(); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); }
  };
  return (
    <li>
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-display text-base font-extrabold">{poll.question}</h2>
          <Badge tone={poll.status === 'open' ? 'mint' : 'coral'}>{poll.status === 'open' ? 'Open' : 'Closed'}</Badge>
          <Badge>{poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}</Badge>
          <Badge>Deleted in {daysLeft(poll.expires_at)} days</Badge>
        </div>
        <CopyLink url={pollLink(poll.id)} />
        <ErrorNotice error={error} />
        {confirming ? (
          <div role="alertdialog" aria-label={`Delete ${poll.question}`} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
            <p className="mr-auto text-[13px] font-bold text-text-primary">Delete this poll and its {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}? This cannot be undone.</p>
            <SecondaryButton danger disabled={busy} onClick={() => run(() => polls.remove(poll.id))}>Yes, delete</SecondaryButton>
            <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Link href={`/v/${poll.id}`} className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">See results</Link>
            <SecondaryButton disabled={busy} onClick={() => run(() => polls.setClosed(poll.id, poll.status === 'open'))}>{poll.status === 'open' ? 'Close it' : 'Reopen it'}</SecondaryButton>
            <SecondaryButton danger onClick={() => setConfirming(true)}>Delete</SecondaryButton>
          </div>
        )}
      </Panel>
    </li>
  );
}
