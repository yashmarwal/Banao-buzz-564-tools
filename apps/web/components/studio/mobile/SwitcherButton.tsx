'use client';

import React from 'react';
import { Layers } from 'lucide-react';

interface SwitcherButtonProps {
  /** How many tools are open. */
  count: number;
  /** Something in the menu needs a look (Tray items about to be deleted). */
  attention?: boolean;
  onOpen: () => void;
}

/**
 * The one button that opens the tools menu: switch between open tools, jump back to a recent one, find a new one,
 * reach the Tray. Sits at thumb height beside the main action, with a count of what is open.
 */
export function SwitcherButton({ count, attention = false, onOpen }: SwitcherButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Tools menu, ${count} ${count === 1 ? 'tool' : 'tools'} open${attention ? ', Tray items will be deleted soon' : ''}`}
      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-pop-ink bg-surface text-text-primary shadow-toon-sm active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
    >
      <Layers className="h-6 w-6" aria-hidden="true" />
      {/* keyed by the count so it bumps each time a tool is opened or closed */}
      <span
        key={count}
        aria-hidden="true"
        className="bump absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-sun px-1 text-[11px] font-extrabold leading-none text-pop-ink dark:border-black"
      >
        {count}
      </span>
      {attention && <span aria-hidden="true" className="soft-pulse absolute -left-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-pop-ink bg-pop-sun dark:border-black" />}
    </button>
  );
}
