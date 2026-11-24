'use client';

import React from 'react';
import { X, Plus } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { StudioTab } from '@/lib/studio/workspace';

interface TabsSheetProps {
  open: boolean;
  onClose: () => void;
  tabs: StudioTab[];
  activeId: string | null;
  titleFor: (tab: StudioTab) => string;
  categoryFor: (tab: StudioTab) => string;
  onActivate: (id: string) => void;
  onCloseTab: (id: string) => void;
  /** Close this sheet and open the Tools sheet. */
  onNew: () => void;
}

/** Everything you have open, one card each. Tap to switch, ✕ to close. */
export function TabsSheet({ open, onClose, tabs, activeId, titleFor, categoryFor, onActivate, onCloseTab, onNew }: TabsSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Open tools" initialFocus="none">
      {tabs.length === 0 ? (
        <p className="px-1 py-6 text-[14px] font-semibold leading-snug text-text-muted">
          Nothing is open. Open a tool and it stays here, with everything you typed, until you close it.
        </p>
      ) : (
        <ul className="space-y-2 pt-1">
          {tabs.map((tab) => {
            const active = tab.id === activeId;
            const title = titleFor(tab);
            return (
              <li key={tab.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  onClick={() => {
                    onActivate(tab.id);
                    onClose();
                  }}
                  className={`flex min-h-14 min-w-0 flex-1 flex-col justify-center rounded-xl border-2 px-3.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                    active ? 'border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm' : 'border-border-strong bg-surface text-text-primary active:bg-canvas'
                  }`}
                >
                  <span className="truncate text-[15px] font-extrabold">{title}</span>
                  <span className={`truncate text-[12px] font-semibold ${active ? 'text-pop-ink/70' : 'text-text-muted'}`}>
                    {categoryFor(tab)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Close ${title}`}
                  onClick={() => onCloseTab(tab.id)}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-border-strong bg-surface text-text-secondary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={onNew}
        className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-surface text-[14px] font-extrabold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent dark:border-black"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Open another tool
      </button>
    </BottomSheet>
  );
}
