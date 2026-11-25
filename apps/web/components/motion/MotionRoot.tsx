'use client';

import React from 'react';
import { LazyMotion, MotionConfig } from 'framer-motion';

// The animation engine loads after the page is interactive, in its own file, so it never delays first paint.
const loadFeatures = () => import('./features').then((mod) => mod.default);

/**
 * Wraps the app once. `reducedMotion="user"` means anyone whose device asks for less motion gets none of the
 * movement (fades only), without every component having to check.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadFeatures} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
