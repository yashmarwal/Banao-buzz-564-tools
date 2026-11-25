'use client';

import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { usePullDown } from '@/hooks/usePullDown';

interface AppBarProps {
  kicker?: string;
  title: string;
  /** Extra buttons (the favourite heart). */
  right?: React.ReactNode;
  /** Open the Control panel (button, or pull down on the bar). */
  onOpenControl: () => void;
  /** Heading level: the screen's one h1. */
  as?: 'h1' | 'h2';
}

/** The strip at the top of an app: its name, its own buttons, and the way into the Control panel. */
export function AppBar({ kicker, title, right, onOpenControl, as: Heading = 'h1' }: AppBarProps) {
  const pull = usePullDown(onOpenControl);
  return (
    <header
      {...pull}
      className="flex shrink-0 items-center gap-0.5 border-b-2 border-pop-ink bg-surface pl-4 pr-1 dark:border-black"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="min-w-0 flex-1 py-2">
        {kicker && <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-text-muted">{kicker}</p>}
        <Heading className="truncate font-display text-[18px] font-extrabold leading-tight text-text-primary">{title}</Heading>
      </div>
      {right}
      <button
        type="button"
        onClick={onOpenControl}
        aria-haspopup="dialog"
        aria-label="Control panel"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>
    </header>
  );
}
