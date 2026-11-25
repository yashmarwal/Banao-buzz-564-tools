'use client';

import { useRef } from 'react';
import type React from 'react';

/**
 * A swipe down on the element it is spread onto, like pulling a phone's notification shade. Taps and sideways
 * swipes are left alone, so buttons inside still work.
 */
export function usePullDown(onPull: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (!start.current) return;
      const t = e.touches[0];
      const down = t.clientY - start.current.y;
      const across = Math.abs(t.clientX - start.current.x);
      if (down > 48 && across < 40) {
        start.current = null;
        onPull();
      }
    },
    onTouchEnd: () => {
      start.current = null;
    }
  };
}
