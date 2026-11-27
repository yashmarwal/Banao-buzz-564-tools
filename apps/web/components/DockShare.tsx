import React from 'react';
import Link from 'next/link';

/**
 * "Together" in the phone dock: the online features for doing things with other people (trips, games, polls, forms,
 * your own page). Two figures take turns bobbing, as if they are talking; it stops for people who prefer reduced motion
 * (see the together- rules in globals.css). It keeps the look of the other dock items.
 */
export function DockShare({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/share"
      aria-label="Together: plan trips, play games, polls, forms and your own page"
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10.5px] font-extrabold leading-none text-text-secondary ${className}`}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
        <g className="together-person together-person-a">
          <circle cx="8" cy="8" r="3.2" />
          <path d="M2.5 20.5c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5" />
        </g>
        <g className="together-person together-person-b">
          <circle cx="16.5" cy="8" r="3.2" />
          <path d="M11.5 20.5c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5" />
        </g>
      </svg>
      Together
    </Link>
  );
}
