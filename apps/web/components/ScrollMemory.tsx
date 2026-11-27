'use client';

import { useEffect } from 'react';

/**
 * Back returns to the same place on the page you left. Each page's scroll position is kept in its history step, and when
 * you go back to that step the position is put back (the page itself may draw a moment later, so this keeps trying for a
 * short while). Without this, Back lands at the top or bottom, or wherever the page happens to draw first.
 */
export function ScrollMemory() {
  useEffect(() => {
    let frame = 0;
    let timers: number[] = [];

    const remember = () => {
      frame = 0;
      const cur = (window.history.state ?? {}) as Record<string, unknown>;
      if (cur.scrollY !== window.scrollY) window.history.replaceState({ ...cur, scrollY: window.scrollY }, '');
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(remember);
    };
    const onPop = (e: PopStateEvent) => {
      const y = (e.state as { scrollY?: unknown } | null)?.scrollY;
      if (typeof y !== 'number') return;
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
      const started = Date.now();
      const place = () => {
        window.scrollTo(0, y);
        if (Math.abs(window.scrollY - y) > 2 && Date.now() - started < 1500) timers.push(window.setTimeout(place, 60));
      };
      place();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPop);
      if (frame) cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return null;
}
