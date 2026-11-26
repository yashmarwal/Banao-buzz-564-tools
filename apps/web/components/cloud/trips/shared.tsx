'use client';

import React, { useCallback, useState } from 'react';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { dayDate } from '@/lib/cloud/trip-rules';

export const tripLink = (code: string): string => `${typeof window === 'undefined' ? '' : window.location.origin}/t/${code}`;

/** A problem with what someone typed, said right where they are typing. */
export function Problem({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="rounded-lg border-2 border-pop-coral bg-[#FFE9E3] px-3 py-2 text-[13px] font-bold text-text-primary">{message}</p>;
}

/** A plain labelled input with the same look as the other online features. */
export const FIELD = 'w-full min-h-[44px] rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-2 focus:ring-accent-light';

/** "Mon, 5 Jan" for a calendar date. */
export function prettyDate(date: string | null): string {
  if (!date) return '';
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function dayTitle(start: string | null, day: number): string {
  const d = dayDate(start, day);
  return d ? `Day ${day} · ${prettyDate(d)}` : `Day ${day}`;
}

/**
 * Runs one change (add, delete, tick...) and then refreshes the trip. One at a time, and a failure is shown instead of
 * lost. Everything a tab does goes through here so none of them can forget to handle an error.
 */
export function useAct(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const run = useCallback(async (action: () => Promise<unknown>, refresh = true): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (refresh) await reload();
      return true;
    } catch (err) {
      setError(toCloudError(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, [reload]);
  return { run, busy, error, clearError: () => setError(null) };
}
export type Act = ReturnType<typeof useAct>;
