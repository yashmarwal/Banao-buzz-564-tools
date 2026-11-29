'use client';

import { useEffect } from 'react';

/**
 * Back returns to the same place on the page you left. Each page's scroll position is kept in its history step, and when
 * you go back to that step the position is put back (the page itself may draw a moment later, so this keeps trying for a
 * short while). Without this, Back lands at the top or bottom, or wherever the page happens to draw first.
 */
export function ScrollMemory() {
  useEffect(() => {
    let pause = 0;
    let timers: number[] = [];

    // Write the position once the page has stopped moving, not on every frame of a scroll: a history write per frame
    // makes a phone's scrolling stutter, and the position only matters when you leave the page.
    const remember = () => {
      pause = 0;
      const cur = (window.history.state ?? {}) as Record<string, unknown>;
      if (cur.scrollY !== window.scrollY) window.history.replaceState({ ...cur, scrollY: window.scrollY }, '');
    };
    // At most every 150 ms while scrolling, and once more when it stops; and at every press, so a tap that leads
    // somewhere else always saves where you were first.
    let lastWrite = 0;
    const onScroll = () => {
      window.clearTimeout(pause);
      if (Date.now() - lastWrite >= 150) {
        lastWrite = Date.now();
        remember();
      } else {
        pause = window.setTimeout(() => { lastWrite = Date.now(); remember(); }, 150);
      }
    };
    const onLeave = () => {
      window.clearTimeout(pause);
      lastWrite = Date.now();
      remember();
    };
    // Going back puts the page where it was. Anything the person does (a touch, a wheel, a key) takes over at once.
    const stopPlacing = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const onPop = (e: PopStateEvent) => {
      const y = (e.state as { scrollY?: unknown } | null)?.scrollY;
      if (typeof y !== 'number') return;
      stopPlacing();
      const started = Date.now();
      const place = () => {
        window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
        if (Math.abs(window.scrollY - y) > 2 && Date.now() - started < 1500) timers.push(window.setTimeout(place, 60));
      };
      place();
    };
    const onHide = () => { if (document.visibilityState === 'hidden') onLeave(); };
    const passive = { passive: true } as const;

    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('popstate', onPop);
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('pointerdown', onLeave, true);
    for (const touch of ['touchstart', 'wheel', 'keydown'] as const) window.addEventListener(touch, stopPlacing, passive);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('pointerdown', onLeave, true);
      for (const touch of ['touchstart', 'wheel', 'keydown'] as const) window.removeEventListener(touch, stopPlacing);
      window.clearTimeout(pause);
      stopPlacing();
    };
  }, []);

  return null;
}
