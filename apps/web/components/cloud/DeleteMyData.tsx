'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { callCloud } from '@/lib/cloud/rpc';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { ErrorNotice, Panel, SecondaryButton } from './ui';

/** The promise "you can delete everything you made" as a button. Shown only to a signed-in person. */
export function DeleteMyData() {
  const { isConfigured, user } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  if (!isConfigured || !user) return null;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await callCloud<{ deleted: number }>('delete_my_cloud_data');
      setDone(result.deleted);
      setConfirming(false);
    } catch (err) {
      setError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="mt-8 max-w-2xl space-y-3" aria-label="Your data">
      <h2 className="font-display text-base font-extrabold">Your data</h2>
      <p className="text-[13px] leading-relaxed text-text-secondary">Everything here is deleted by itself after a short time. If you want it gone now, you can delete everything you made in Share &amp; Play, including answers you gave to other people&apos;s forms.</p>
      {done !== null && <p role="status" className="text-[13px] font-bold text-emerald-700">Done. {done} {done === 1 ? 'item was' : 'items were'} deleted.</p>}
      <ErrorNotice error={error} />
      {confirming ? (
        <div role="alertdialog" aria-label="Delete everything I made" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
          <p className="mr-auto text-[13px] font-bold text-text-primary">Delete everything you made in Share &amp; Play? This cannot be undone.</p>
          <SecondaryButton danger disabled={busy} onClick={run}>Yes, delete it all</SecondaryButton>
          <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
        </div>
      ) : (
        <SecondaryButton danger onClick={() => { setDone(null); setConfirming(true); }}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete everything I made</SecondaryButton>
      )}
    </Panel>
  );
}
