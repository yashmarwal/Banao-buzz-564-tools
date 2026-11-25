'use client';

import React, { useMemo } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Inbox, Plus, Search, User, Workflow, X } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { getToolGlyph } from '@/components/ToolGlyph';
import { useToolLibrary } from '@/hooks/useToolLibrary';
import { openableTool } from '@/lib/studio/registry';
import { riseIn, stagger } from '@/lib/motion';
import type { StudioTab } from '@/lib/studio/workspace';

interface SwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  tabs: StudioTab[];
  activeId: string | null;
  titleFor: (tab: StudioTab) => string;
  categoryFor: (tab: StudioTab) => string;
  onActivate: (id: string) => void;
  onCloseTab: (id: string) => void;
  onOpenTool: (tool: ToolItem) => void;
  /** Search the whole library. */
  onFind: () => void;
  onOpenRecipes: () => void;
  trayCount: number;
  /** Tray items that will be deleted within the warning window. */
  trayExpiring: number;
  onOpenTray: () => void;
  onOpenMe: () => void;
}

const TILE_COLOURS = ['bg-pop-sun', 'bg-pop-mint', 'bg-pop-sky', 'bg-pop-lilac', 'bg-pop-pink', 'bg-pop-coral'] as const;
const colourFor = (key: string) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TILE_COLOURS[h % TILE_COLOURS.length];
};

/**
 * The tools menu, like a phone's recents screen: every open tool as a card you tap to switch to (or close),
 * recently used tools to jump back to, and the way to find a new one. Everything else (Tray, Recipes, settings)
 * is one tap away at the bottom.
 */
export function SwitcherSheet({
  open, onClose, tabs, activeId, titleFor, categoryFor, onActivate, onCloseTab, onOpenTool, onFind, onOpenRecipes,
  trayCount, trayExpiring, onOpenTray, onOpenMe
}: SwitcherSheetProps) {
  const { recent } = useToolLibrary();
  const openSlugs = useMemo(() => new Set(tabs.map((t) => t.slug).filter(Boolean)), [tabs]);
  const recents = useMemo(() => recent.filter((t) => !openSlugs.has(t.slug)).slice(0, 8), [recent, openSlugs]);

  const quick =
    'relative flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-border-strong bg-surface px-2 text-[13px] font-extrabold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

  return (
    <BottomSheet open={open} onClose={onClose} title="Your tools" tall initialFocus="none">
      <button
        type="button"
        onClick={onFind}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-border-strong bg-canvas px-4 text-left text-[15px] font-semibold text-text-muted active:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
        Find a tool
      </button>

      <nav aria-label="More" className="grid grid-cols-3 gap-2 pt-3">
        <button type="button" onClick={onOpenTray} className={quick}>
          <Inbox className="h-4 w-4" aria-hidden="true" />
          Tray{trayCount > 0 ? ` (${trayCount})` : ''}
          {trayExpiring > 0 && <span aria-hidden="true" className="soft-pulse absolute right-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-pop-ink bg-pop-sun dark:border-black" />}
        </button>
        <button type="button" onClick={onOpenRecipes} className={quick}>
          <Workflow className="h-4 w-4" aria-hidden="true" />
          Recipes
        </button>
        <button type="button" onClick={onOpenMe} className={quick}>
          <User className="h-4 w-4" aria-hidden="true" />
          Me
        </button>
      </nav>

      <section aria-label="Open tools">
        <h3 className="px-1 pb-2 pt-5 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
          Open now <span className="text-text-secondary">({tabs.length})</span>
        </h3>
        <m.ul className="grid grid-cols-2 gap-3" variants={stagger()} initial="hidden" animate="show">
          <AnimatePresence mode="popLayout" initial={false}>
            {tabs.map((tab) => {
              const active = tab.id === activeId;
              const tool = tab.kind === 'tool' ? openableTool(tab.slug || '') : null;
              const Glyph = tool ? getToolGlyph(tool) : Workflow;
              const title = titleFor(tab);
              return (
                <m.li key={tab.id} layout variants={riseIn} initial="hidden" animate="show" exit="exit" className="relative h-full">
                  <button
                    type="button"
                    aria-current={active ? 'true' : undefined}
                    onClick={() => {
                      onActivate(tab.id);
                      onClose();
                    }}
                    className={`flex h-full min-h-[132px] w-full flex-col justify-between gap-2 rounded-2xl border-2 p-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active ? 'border-pop-ink bg-surface shadow-toon-sm dark:border-black' : 'border-border-strong bg-surface active:bg-canvas'
                    }`}
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 border-pop-ink text-pop-ink dark:border-black ${colourFor(tab.slug || tab.id)}`}>
                      <Glyph className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-[14px] font-extrabold leading-tight text-text-primary">{title}</span>
                      <span className={`mt-0.5 block truncate text-[11px] font-semibold ${active ? 'text-accent' : 'text-text-muted'}`}>
                        {active ? 'Viewing' : categoryFor(tab)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${title}`}
                    onClick={() => onCloseTab(tab.id)}
                    className="absolute right-0 top-0 flex h-11 w-11 items-start justify-end p-1.5 text-text-muted active:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-canvas">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </m.li>
              );
            })}
            <m.li key="new" layout variants={riseIn} initial="hidden" animate="show" className="h-full">
              <button
                type="button"
                onClick={onFind}
                className="flex h-full min-h-[132px] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border-strong text-text-secondary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Plus className="h-6 w-6" aria-hidden="true" />
                <span className="text-[13px] font-extrabold">Open a tool</span>
              </button>
            </m.li>
          </AnimatePresence>
        </m.ul>
      </section>

      {recents.length > 0 && (
        <section aria-label="Recent tools">
          <h3 className="px-1 pb-2 pt-5 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">Recent</h3>
          <m.ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1" variants={stagger(0.03)} initial="hidden" animate="show">
            {recents.map((tool) => {
              const Glyph = getToolGlyph(tool);
              return (
                <m.li key={tool.id} variants={riseIn} className="shrink-0 snap-start">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTool(tool);
                      onClose();
                    }}
                    className="flex min-h-12 max-w-[220px] items-center gap-2 rounded-full border-2 border-border-strong bg-surface px-3.5 text-[13px] font-bold text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Glyph className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate">{tool.title}</span>
                  </button>
                </m.li>
              );
            })}
          </m.ul>
        </section>
      )}

    </BottomSheet>
  );
}
