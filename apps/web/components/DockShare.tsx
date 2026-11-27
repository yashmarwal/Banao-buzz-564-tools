import React from 'react';
import Link from 'next/link';
import { Users } from 'lucide-react';

/**
 * "Together" in the phone dock: the online features for doing things with other people (trips, games, polls, forms,
 * your own page). It has the same look as the other dock items; its icon nudges now and then, and stops for people who
 * prefer reduced motion (see together-nudge in globals.css).
 */
export function DockShare({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/share"
      aria-label="Together: plan trips, play games, polls, forms and your own page"
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10.5px] font-extrabold leading-none text-text-secondary ${className}`}
    >
      <Users className="together-nudge h-[22px] w-[22px] shrink-0" aria-hidden="true" />
      Together
    </Link>
  );
}
