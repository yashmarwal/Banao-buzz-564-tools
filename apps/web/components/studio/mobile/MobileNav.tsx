'use client';

import React from 'react';
import { LayoutGrid, Layers, Inbox, User } from 'lucide-react';

export type MobileSheetId = 'tools' | 'tabs' | 'tray' | 'me';

interface MobileNavProps {
  open: MobileSheetId | null;
  tabCount: number;
  trayCount: number;
  onOpen: (sheet: MobileSheetId) => void;
}

/** Thumb-reach navigation. Four destinations, labels always visible, nothing hidden behind a bare icon. */
export function MobileNav({ open, tabCount, trayCount, onOpen }: MobileNavProps) {
  const items: Array<{ id: MobileSheetId; label: string; icon: React.ComponentType<{ className?: string }>; count?: number; spoken: string }> = [
    { id: 'tools', label: 'Tools', icon: LayoutGrid, spoken: 'Tools' },
    { id: 'tabs', label: 'Tabs', icon: Layers, count: tabCount, spoken: `Tabs, ${tabCount} open` },
    { id: 'tray', label: 'Tray', icon: Inbox, count: trayCount, spoken: `Tray, ${trayCount} ${trayCount === 1 ? 'item' : 'items'}` },
    { id: 'me', label: 'Me', icon: User, spoken: 'Me' }
  ];

  return (
    <nav
      aria-label="Studio"
      className="grid shrink-0 grid-cols-4 border-t-2 border-pop-ink bg-surface dark:border-black"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {items.map(({ id, label, icon: Icon, count, spoken }) => {
        const active = open === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={spoken}
            aria-haspopup="dialog"
            aria-expanded={active}
            onClick={() => onOpen(id)}
            className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
              active ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary active:bg-canvas'
            }`}
          >
            <span className="relative">
              <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
              {count !== undefined && count > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-pop-ink px-1 text-center text-[10px] font-extrabold leading-[18px] text-white"
                >
                  {count}
                </span>
              )}
            </span>
            <span aria-hidden="true">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
