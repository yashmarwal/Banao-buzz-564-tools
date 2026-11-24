'use client';

import React from 'react';
import { X, Plus } from 'lucide-react';
import type { StudioTab } from '@/lib/studio/workspace';

/** DOM ids shared by the tab strip and the panels it controls (aria-controls / aria-labelledby). */
export const tabDomId = (tab: StudioTab) => `studio-tab-${tab.id.replace(/[^a-z0-9-]/gi, '-')}`;
export const panelDomId = (tab: StudioTab) => `studio-panel-${tab.id.replace(/[^a-z0-9-]/gi, '-')}`;

interface TabStripProps {
  tabs: StudioTab[];
  activeId: string | null;
  titleFor: (tab: StudioTab) => string;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
}

export function TabStrip({ tabs, activeId, titleFor, onActivate, onClose, onNew }: TabStripProps) {
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;

    e.preventDefault();
    const target = tabs[next];
    onActivate(target.id);
    requestAnimationFrame(() => document.getElementById(tabDomId(target))?.focus());
  };

  return (
    <div className="flex items-end gap-2 border-b-2 border-pop-ink bg-canvas px-3 pt-2 dark:border-black">
      <div role="tablist" aria-label="Open tools" className="flex min-w-0 flex-1 items-end gap-1.5 overflow-x-auto pb-1.5 pr-1">
        {tabs.map((tab, index) => {
          const active = tab.id === activeId;
          const title = titleFor(tab);
          return (
            <div
              key={tab.id}
              role="presentation"
              className={`flex shrink-0 items-center rounded-xl border-2 transition-colors ${
                active
                  ? 'border-pop-ink bg-surface text-text-primary shadow-toon-sm dark:border-black'
                  : 'border-transparent text-text-secondary hover:bg-surface'
              }`}
            >
              <button
                type="button"
                role="tab"
                id={tabDomId(tab)}
                aria-selected={active}
                aria-controls={panelDomId(tab)}
                tabIndex={active ? 0 : -1}
                onClick={() => onActivate(tab.id)}
                onKeyDown={(e) => onKeyDown(e, index)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onClose(tab.id);
                  }
                }}
                className="min-h-10 max-w-[200px] truncate rounded-l-xl px-3 text-[13px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {title}
              </button>
              <button
                type="button"
                aria-label={`Close ${title}`}
                title={`Close ${title}`}
                onClick={() => onClose(tab.id)}
                className="mr-1 flex h-7 w-7 items-center justify-center rounded-lg text-text-muted hover:bg-canvas hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onNew}
        aria-label="Open a tool"
        title="Open a tool (Ctrl+K)"
        className="mb-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface text-text-primary hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
