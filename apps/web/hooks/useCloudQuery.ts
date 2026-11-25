'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudError, toCloudError } from '@/lib/cloud/errors';

interface Options {
  /** Ask again this often (milliseconds). Pauses while the tab is hidden. Leave out to ask once. */
  pollMs?: number;
  /** Do not ask yet (for example until someone is signed in). */
  enabled?: boolean;
}

/**
 * Loads something from the online service, and (optionally) keeps it fresh. The newest answer always wins, a failure
 * while refreshing keeps what was already on screen, and nothing runs after the screen is gone.
 */
export function useCloudQuery<T>(load: () => Promise<T>, deps: unknown[], { pollMs, enabled = true }: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<CloudError | null>(null);
  const [loading, setLoading] = useState(enabled);
  const latest = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const value = await loadRef.current();
      if (mine !== latest.current) return;
      setData(value);
      setError(null);
    } catch (err) {
      if (mine !== latest.current) return;
      setError(toCloudError(err));
    } finally {
      if (mine === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    setLoading(true);
    setData(null);
    setError(null);
    void reload();
    return () => { latest.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reload, ...deps]);

  useEffect(() => {
    if (!enabled || !pollMs) return;
    const tick = () => { if (document.visibilityState === 'visible') void reload(); };
    const timer = setInterval(tick, pollMs);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [enabled, pollMs, reload]);

  return { data, error, loading, reload, setData };
}
