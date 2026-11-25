'use client';

import React from 'react';
import Link from 'next/link';
import { ClipboardList, BarChart3, Globe, Gamepad2, Plane, ArrowUpRight } from 'lucide-react';
import { CloudShell } from './CloudShell';
import { DeleteMyData } from './DeleteMyData';

/** Every online feature that is built. Add a card here when a new one ships. */
const FEATURES = [
  { href: '/share/forms', title: 'Forms', blurb: 'Ask up to 10 questions and share one link. Read the answers here, without names.', Icon: ClipboardList, tint: 'bg-[#E8F1FF]' },
  { href: '/share/polls', title: 'Polls', blurb: 'One question, up to 6 answers, one vote each. Watch the results move.', Icon: BarChart3, tint: 'bg-[#FFE9D6]' },
  { href: '/share/landing', title: 'Landing page', blurb: 'One simple public page for your business, with a contact form that opens WhatsApp or email.', Icon: Globe, tint: 'bg-[#E4F7EC]' },
  { href: '/share/trips', title: 'Trip planner', blurb: 'Plan a trip together: a plan for each day, a packing list, and who owes whom.', Icon: Plane, tint: 'bg-[#E1F3FA]' },
  { href: '/share/games', title: 'Games', blurb: 'Tic-tac-toe, snakes & ladders, ludo and chess with friends, each on their own phone.', Icon: Gamepad2, tint: 'bg-[#EDE7FF]' }
];

export function ShareHub() {
  return (
    <CloudShell title="Share & Play" subtitle="Things that need a shared place online. They are free, you sign in to use them, and everything is deleted automatically after a short time.">
      <ul className="stagger-in grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Share and play">
        {FEATURES.map(({ href, title, blurb, Icon, tint }) => (
          <li key={href}>
            <Link href={href} className="lift group flex h-full flex-col gap-3 rounded-2xl border-2 border-pop-ink bg-surface p-5 shadow-toon-sm focus-ring dark:border-black">
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 border-pop-ink ${tint} dark:border-black`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
              <span className="flex items-center gap-1.5 font-display text-lg font-extrabold">{title} <ArrowUpRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" /></span>
              <span className="text-sm leading-relaxed text-text-secondary">{blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
      <DeleteMyData />
    </CloudShell>
  );
}
