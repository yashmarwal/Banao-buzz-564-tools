import React from 'react';
import Link from 'next/link';

export interface Pill { href: string; label: string }

const COLOURS = ['bg-[#FFE0D6]', 'bg-[#D9EEFF]', 'bg-[#D6F7E7]', 'bg-[#EDE2FF]'];

/**
 * A row of pills that drifts sideways on its own, like a ticker. The list is shown twice end to end so the loop has
 * no jump; the second copy is hidden from screen readers and from the tab key. It stops while it is pointed at or
 * focused, and for people who ask for less motion it becomes an ordinary row they can swipe (see .marquee-* in
 * globals.css).
 */
export function PillMarquee({ label, pills }: { label: string; pills: Pill[] }) {
  const copy = (hidden: boolean) =>
    pills.map((pill, i) => (
      <li key={`${hidden ? 'b' : 'a'}-${pill.href}-${pill.label}`} className={`shrink-0 pr-2 ${hidden ? 'marquee-copy' : ''}`} aria-hidden={hidden || undefined}>
        <Link
          href={pill.href}
          tabIndex={hidden ? -1 : undefined}
          className={`block whitespace-nowrap rounded-full border-2 border-pop-ink px-3 py-1.5 text-[11.5px] font-bold text-[#171326] shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black ${COLOURS[i % COLOURS.length]}`}
        >
          {pill.label}
        </Link>
      </li>
    ));

  return (
    <div className="mt-4 flex items-center gap-3">
      <span className="shrink-0 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-text-muted">{label}</span>
      <div className="marquee-viewport min-w-0 flex-1 overflow-hidden py-1.5 pb-2">
        <ul className="marquee-track marquee-pills">
          {copy(false)}
          {copy(true)}
        </ul>
      </div>
    </div>
  );
}
