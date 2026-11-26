'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

type Phase = 'idle' | 'loading' | 'done';

/**
 * A thin bar across the top while the next page is on its way, so a tap never feels ignored. It starts on any click
 * that goes to another page of this site, finishes when the address changes, and gives up by itself after 15 seconds.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>('idle');

  useEffect(() => {
    setPhase((p) => (p === 'loading' ? 'done' : p));
    const t = setTimeout(() => setPhase((p) => (p === 'done' ? 'idle' : p)), 350);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (phase !== 'loading') return;
    const t = setTimeout(() => setPhase('idle'), 15000);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      let url: URL;
      try { url = new URL(a.href, location.href); } catch { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // the same page, or a jump inside it
      setPhase('loading');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
      style={{ opacity: phase === 'idle' ? 0 : 1, transition: 'opacity 250ms var(--ease-out)' }}
    >
      <div
        className="h-full bg-accent motion-reduce:!transition-none"
        style={{
          width: phase === 'idle' ? '0%' : phase === 'loading' ? '85%' : '100%',
          transition: phase === 'loading' ? 'width 8s var(--ease-out)' : phase === 'done' ? 'width 200ms var(--ease-out)' : 'none'
        }}
      />
    </div>
  );
}
