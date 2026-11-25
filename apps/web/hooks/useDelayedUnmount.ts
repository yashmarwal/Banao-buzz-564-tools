'use client';

import { useEffect, useState } from 'react';

/**
 * Lets something animate out. While `open` is true it is mounted. When `open` turns false it stays mounted for
 * `ms` (the length of the exit animation, marked by `closing`), then goes. People who ask for less motion get no
 * delay, so nothing lingers for them.
 */
export function useDelayedUnmount(open: boolean, ms = 200): { mounted: boolean; closing: boolean } {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setMounted(false);
      return;
    }
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
  }, [open, ms]);

  return { mounted: open || mounted, closing: !open && mounted };
}
