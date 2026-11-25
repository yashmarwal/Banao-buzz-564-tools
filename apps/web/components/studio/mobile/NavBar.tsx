'use client';

import React from 'react';
import { ChevronLeft, Circle, Square } from 'lucide-react';

interface NavBarProps {
  canGoBack: boolean;
  onBack: () => void;
  onHome: () => void;
  onRecents: () => void;
  /** Home is the screen on show. */
  atHome: boolean;
  /** Recents is the screen on show. */
  recentsOpen: boolean;
  /** How many apps are open. */
  openCount: number;
}

const button =
  'relative flex h-12 items-center justify-center text-text-primary transition-transform duration-100 active:scale-90 disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent';

/** The three phone buttons: Back, Home, Recent apps. Always at the bottom, always the same place. */
export function NavBar({ canGoBack, onBack, onHome, onRecents, atHome, recentsOpen, openCount }: NavBarProps) {
  return (
    <nav
      aria-label="Phone navigation"
      className="grid shrink-0 grid-cols-3 border-t-2 border-pop-ink bg-surface dark:border-black"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button type="button" aria-label="Back" onClick={onBack} disabled={!canGoBack} className={button}>
        <ChevronLeft className="h-7 w-7" aria-hidden="true" />
      </button>
      <button type="button" aria-label="Home" aria-current={atHome ? 'page' : undefined} onClick={onHome} className={button}>
        <Circle className={`h-6 w-6 ${atHome ? 'fill-current' : ''}`} strokeWidth={2.5} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Recent apps, ${openCount} open`}
        aria-pressed={recentsOpen}
        onClick={onRecents}
        className={button}
      >
        <Square className={`h-5 w-5 ${recentsOpen ? 'fill-current' : ''}`} strokeWidth={2.5} aria-hidden="true" />
        {openCount > 0 && (
          <span key={openCount} aria-hidden="true" className="bump absolute right-[22%] top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pop-sun px-1 text-[10.5px] font-extrabold leading-none text-pop-ink">
            {openCount}
          </span>
        )}
      </button>
    </nav>
  );
}
