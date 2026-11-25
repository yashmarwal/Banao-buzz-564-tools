'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { forms, type MyForm } from '@/lib/cloud/forms';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, ErrorNotice, Panel, PrimaryButton, SecondaryButton, daysLeft } from '../ui';
import { FormBuilder } from './FormBuilder';

export function formLink(id: string): string {
  return `${typeof window === 'undefined' ? '' : window.location.origin}/f/${id}`;
}

export function FormsDashboard() {
  return (
    <CloudShell title="Forms" subtitle={`Ask up to ${L.form_questions} questions and share one link. People sign in to answer, so each person answers once. You read the answers here, without names.`} back={{ href: '/share', label: 'Share & Play' }}>
      <CloudGate><Inner /></CloudGate>
    </CloudShell>
  );
}

function Inner() {
  const { data, error, loading, reload } = useCloudQuery(forms.mine, []);
  const [building, setBuilding] = useState(false);
  const [justMade, setJustMade] = useState<string | null>(null);

  if (loading) return <div className="skeleton h-40 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading your forms" />;
  if (error && !data) return <ErrorNotice error={error} onRetry={reload} />;
  const mine = data ?? [];
  const full = mine.length >= L.forms_total;

  return (
    <div className="max-w-2xl space-y-5">
      {justMade && (
        <Panel tone="mint" role="status" className="space-y-3">
          <p className="font-extrabold">Your form is ready. Share this link:</p>
          <CopyLink url={formLink(justMade)} />
        </Panel>
      )}

      {building ? (
        <FormBuilder
          onCancel={() => setBuilding(false)}
          onCreated={(id) => { setBuilding(false); setJustMade(id); void reload(); }}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <PrimaryButton disabled={full} onClick={() => { setJustMade(null); setBuilding(true); }}><Plus className="h-4 w-4" aria-hidden="true" /> New form</PrimaryButton>
          <span className="text-[12px] font-semibold text-text-muted">{mine.length} of {L.forms_total} forms{full ? ' (delete one to make another)' : ''}</span>
        </div>
      )}

      {mine.length === 0 && !building && <p className="text-sm text-text-secondary">You have no forms yet. Make one, then share its link.</p>}

      <ul className="space-y-4" aria-label="Your forms">
        {mine.map((f) => <FormRow key={f.id} form={f} onChanged={reload} />)}
      </ul>
    </div>
  );
}

function FormRow({ form, onChanged }: { form: MyForm; onChanged: () => Promise<void> }) {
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
          <h2 className="mr-auto font-display text-base font-extrabold">{form.title}</h2>
          <Badge tone={form.status === 'open' ? 'mint' : 'coral'}>{form.status === 'open' ? 'Open' : 'Closed'}</Badge>
          <Badge>{form.answer_count} {form.answer_count === 1 ? 'answer' : 'answers'}</Badge>
          <Badge>Deleted in {daysLeft(form.expires_at)} days</Badge>
        </div>
        <CopyLink url={formLink(form.id)} />
        <ErrorNotice error={error} />
        {confirming ? (
          <div role="alertdialog" aria-label={`Delete ${form.title}`} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
            <p className="mr-auto text-[13px] font-bold text-text-primary">Delete this form and its {form.answer_count} {form.answer_count === 1 ? 'answer' : 'answers'}? This cannot be undone.</p>
            <SecondaryButton danger disabled={busy} onClick={() => run(() => forms.remove(form.id))}>Yes, delete</SecondaryButton>
            <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Link href={`/share/forms/${form.id}`} className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">See answers</Link>
            <SecondaryButton disabled={busy} onClick={() => run(() => forms.setClosed(form.id, form.status === 'open'))}>{form.status === 'open' ? 'Close it' : 'Reopen it'}</SecondaryButton>
            <SecondaryButton danger onClick={() => setConfirming(true)}>Delete</SecondaryButton>
          </div>
        )}
      </Panel>
    </li>
  );
}
