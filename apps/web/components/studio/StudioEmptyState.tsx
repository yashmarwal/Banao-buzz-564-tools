'use client';

import React, { useMemo } from 'react';
import { Search, Layers } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { getToolGlyph } from '@/components/ToolGlyph';
import { useToolLibrary } from '@/hooks/useToolLibrary';
import { STARTER_SLUGS, openableTool } from '@/lib/studio/registry';

interface StudioEmptyStateProps {
  onOpenTool: (tool: ToolItem) => void;
  onOpenRecipes: () => void;
  /** Opens search: the ⌘K palette on desktop, the Tools sheet on a phone. */
  onSearch: () => void;
  trayCount: number;
  onOpenTray: () => void;
}

/** Shown when no tab is open. Says why it is empty and what to do next, on desktop and on a phone. */
export function StudioEmptyState({ onOpenTool, onOpenRecipes, onSearch, trayCount, onOpenTray }: StudioEmptyStateProps) {
  const { recent } = useToolLibrary();
  const starters = useMemo(
    () => STARTER_SLUGS.map(openableTool).filter((t): t is ToolItem => t !== null),
    []
  );

  const renderToolButton = (tool: ToolItem) => {
    const Glyph = getToolGlyph(tool);
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onOpenTool(tool)}
        className="flex min-h-12 items-center gap-2.5 rounded-xl border-2 border-border-strong bg-surface px-3 text-left text-[14px] font-bold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-h-11 md:text-[13px]"
      >
        <Glyph className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <span className="truncate">{tool.title}</span>
      </button>
    );
  };

  return (
    <div className="view-in flex h-full items-start justify-center overflow-y-auto p-5 md:items-center md:p-6">
      <div className="w-full max-w-xl text-center">
        <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-text-primary md:text-[30px]">
          Nothing open yet
        </h1>
        <p className="mt-2 text-[14px] font-semibold text-text-secondary">
          Open a tool to start. Keep several open as tabs and switch without losing your work.
        </p>

        <button
          type="button"
          onClick={onSearch}
          className="toon-sm toon-press mx-auto mt-5 flex min-h-12 w-full max-w-md items-center gap-3 rounded-xl bg-surface px-4 text-left text-[14px] font-bold text-text-muted"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">Search tools</span>
          <kbd className="hidden rounded-md border-2 border-border-strong px-1.5 py-0.5 text-[11px] font-extrabold text-text-secondary md:inline">Ctrl K</kbd>
        </button>

        {recent.length > 0 && (
          <section className="mt-7 text-left" aria-label="Recent tools">
            <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">Pick up where you left off</h2>
            <div className="grid gap-2 sm:grid-cols-2">{recent.map(renderToolButton)}</div>
          </section>
        )}

        <section className="mt-7 text-left" aria-label="Popular tools">
          <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">Popular starting points</h2>
          <div className="grid gap-2 sm:grid-cols-2">{starters.map(renderToolButton)}</div>
        </section>

        <button
          type="button"
          onClick={onOpenRecipes}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          Open Recipes: chain tools into one finished pack
        </button>

        {/* With every tab closed there is no tab strip, so keep parked results reachable from here. */}
        {trayCount > 0 && (
          <div>
            <button
              type="button"
              onClick={onOpenTray}
              className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-border-strong bg-surface px-4 text-[13px] font-extrabold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Open Tray ({trayCount})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
