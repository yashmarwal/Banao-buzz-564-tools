'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { m } from 'framer-motion';
import { Inbox, LogOut, Search, Settings, SlidersHorizontal, Workflow } from 'lucide-react';
import { ACTIVE_USER_CATEGORIES, READY_TOOLS, getToolsByUserCategory } from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';
import { getToolGlyph } from '@/components/ToolGlyph';
import { useToolLibrary } from '@/hooks/useToolLibrary';
import { usePullDown } from '@/hooks/usePullDown';
import { STARTER_SLUGS, openableTool } from '@/lib/studio/registry';
import { riseIn, stagger } from '@/lib/motion';
import { tileColour } from '@/lib/ui/tileColour';
import { AppIcon, ToolIcon } from './AppIcon';

interface HomeScreenProps {
  /** Slugs of the apps that are open right now. */
  runningSlugs: Set<string>;
  onOpenTool: (tool: ToolItem) => void;
  onOpenFolder: (category: { id: string; name: string }) => void;
  onSearch: () => void;
  onOpenTray: () => void;
  onOpenRecipes: () => void;
  onOpenSettings: () => void;
  onOpenControl: () => void;
  trayCount: number;
  trayAttention: boolean;
  recipesRunning: boolean;
}

/** A category folder: four of its apps shown small, like a phone's folder. */
function FolderIcon({ category, onOpen }: { category: { id: string; name: string; toolCount: number }; onOpen: () => void }) {
  const preview = getToolsByUserCategory(category.id as never).slice(0, 4);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${category.name} folder, ${category.toolCount} tools`}
      className="group flex min-h-[92px] w-full flex-col items-center gap-1.5 rounded-2xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="grid h-14 w-14 grid-cols-2 gap-1 rounded-2xl border-2 border-pop-ink bg-canvas p-1.5 shadow-toon-sm transition-transform duration-150 group-active:scale-90 dark:border-black">
        {preview.map((tool) => {
          const Glyph = getToolGlyph(tool);
          return (
            <span key={tool.id} className={`flex items-center justify-center rounded-md text-pop-ink ${tileColour(tool.slug)}`}>
              <Glyph className="h-3 w-3" aria-hidden="true" />
            </span>
          );
        })}
      </span>
      <span className="line-clamp-2 w-full break-words text-center text-[11.5px] font-bold leading-tight text-text-primary">{category.name}</span>
    </button>
  );
}

/** The Home screen: your apps as icons, the rest in folders, and a dock for the built-in apps. */
export function HomeScreen({
  runningSlugs, onOpenTool, onOpenFolder, onSearch, onOpenTray, onOpenRecipes, onOpenSettings, onOpenControl,
  trayCount, trayAttention, recipesRunning
}: HomeScreenProps) {
  const { pinned, recent } = useToolLibrary();
  const pull = usePullDown(onOpenControl);
  const starters = useMemo(() => STARTER_SLUGS.map(openableTool).filter((t): t is ToolItem => t !== null), []);
  // Suggestions stay until you have enough of your own apps to fill the screen; they never repeat what is already shown.
  const popular = useMemo(() => {
    if (pinned.length + recent.length >= 8) return [];
    const shown = new Set([...pinned, ...recent].map((t) => t.slug));
    return starters.filter((t) => !shown.has(t.slug));
  }, [starters, pinned, recent]);

  const iconGrid = (tools: ToolItem[]) => (
    <m.ul className="grid grid-cols-4 gap-x-1" variants={stagger(0.025, 0.05)} initial="hidden" animate="show">
      {tools.map((tool) => (
        <m.li key={tool.id} variants={riseIn}>
          <ToolIcon tool={tool} running={runningSlugs.has(tool.slug)} onOpen={() => onOpenTool(tool)} />
        </m.li>
      ))}
    </m.ul>
  );
  const heading = (text: string) => <h2 className="px-1 pb-1 pt-4 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h2>;

  return (
    <div className="relative flex h-full flex-col">
      <header {...pull} className="flex shrink-0 items-start gap-2 px-4 pb-2" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-text-primary">Buzz Studio</h1>
          <p className="text-[13px] font-semibold text-text-muted">Tap an app to open it.</p>
        </div>
        <Link
          href="/"
          aria-label="Exit Studio and go to the home page"
          className="mt-0.5 flex h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-border-strong px-3 text-[13px] font-extrabold text-text-primary active:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <LogOut className="h-4 w-4 -scale-x-100" aria-hidden="true" />
          Exit
        </Link>
        <button
          type="button"
          onClick={onOpenControl}
          aria-haspopup="dialog"
          aria-label="Control panel"
          className="-mr-1.5 mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-primary active:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-24">
        <button
          type="button"
          onClick={onSearch}
          className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-border-strong bg-surface px-4 text-left text-[15px] font-semibold text-text-muted active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          Search {READY_TOOLS.length} tools
        </button>

        {pinned.length > 0 && (
          <section aria-label="Pinned apps">
            {heading('Pinned')}
            {iconGrid(pinned.slice(0, 8))}
          </section>
        )}
        {recent.length > 0 && (
          <section aria-label="Recent apps">
            {heading('Recent')}
            {iconGrid(recent.slice(0, 8))}
          </section>
        )}
        {popular.length > 0 && (
          <section aria-label="Popular apps">
            {heading('Popular')}
            {iconGrid(popular)}
          </section>
        )}

        <section aria-label="All apps">
          {heading('All apps')}
          <m.ul className="grid grid-cols-4 gap-x-1" variants={stagger(0.025, 0.1)} initial="hidden" animate="show">
            {ACTIVE_USER_CATEGORIES.map((category) => (
              <m.li key={category.id} variants={riseIn}>
                <FolderIcon category={category} onOpen={() => onOpenFolder({ id: category.id, name: category.name })} />
              </m.li>
            ))}
          </m.ul>
        </section>
      </div>

      {/* The dock: the built-in apps, always in the same place */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-3">
        <div role="group" aria-label="Dock" className="dock pointer-events-auto grid w-full max-w-xs grid-cols-4 gap-0.5 rounded-2xl border border-pop-ink/20 bg-surface p-1 shadow-[0_8px_24px_rgba(23,19,38,0.16)] dark:border-white/15">
          <AppIcon dock label="Tray" Glyph={Inbox} colourKey="tray" onOpen={onOpenTray} badge={trayCount} attention={trayAttention} />
          <AppIcon dock label="Recipes" Glyph={Workflow} colourKey="recipes" onOpen={onOpenRecipes} running={recipesRunning} />
          <AppIcon dock label="Search" Glyph={Search} colourKey="search" onOpen={onSearch} />
          <AppIcon dock label="Settings" Glyph={Settings} colourKey="settings" onOpen={onOpenSettings} />
        </div>
      </div>
    </div>
  );
}
