import React from 'react';
import Link from 'next/link';
import { Users } from 'lucide-react';

/**
 * "Together" in the phone dock: the online features for doing things with other people (trips, games, polls, forms,
 * your own page). A plain lilac tile with the icon and the name, sized like the other dock items.
 */
export function DockShare({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/share"
      aria-label="Together: plan trips, play games, polls, forms and your own page"
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[#ede2ff] text-[10.5px] font-extrabold leading-none text-[#5b21b6] ${className}`}
    >
      <Users className="h-[22px] w-[22px] shrink-0" aria-hidden="true" />
      Together
    </Link>
  );
}
