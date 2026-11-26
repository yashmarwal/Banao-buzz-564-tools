'use client';

import React from 'react';
import type { ToolItem } from '@banao/shared-types';
import { getToolGlyph, type Glyph } from '@/components/ToolGlyph';
import { tileColour } from '@/lib/ui/tileColour';

interface AppIconProps {
  label: string;
  Glyph: Glyph;
  /** Picks the tile colour, so the same app is always the same colour. */
  colourKey: string;
  onOpen: () => void;
  /** This app is open right now (a small dot, like a running app). */
  running?: boolean;
  /** A count on the corner (Tray items). */
  badge?: number;
  /** Something needs a look: a pulsing dot. */
  attention?: boolean;
  /** Bigger and label-less, for the dock. */
  dock?: boolean;
}

/** One app on the Home screen: a colourful rounded tile with its name underneath. */
export function AppIcon({ label, Glyph, colourKey, onOpen, running = false, badge, attention = false, dock = false }: AppIconProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${label}${running ? ', open' : ''}${badge ? `, ${badge}` : ''}${attention ? ', items will be deleted soon' : ''}`}
      className={`group flex w-full flex-col items-center rounded-2xl p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${dock ? 'min-h-[62px] gap-0.5 p-0.5' : 'min-h-[92px] gap-1.5'}`}
    >
      <span
        className={`relative flex items-center justify-center border-pop-ink text-pop-ink transition-transform ${dock ? 'h-10 w-10 rounded-xl border-[1.5px]' : 'h-14 w-14 rounded-2xl border-2 shadow-toon-sm'} duration-150 group-active:scale-90 dark:border-black ${tileColour(colourKey)}`}
      >
        <Glyph className={dock ? 'h-5 w-5' : 'h-7 w-7'} aria-hidden="true" />
        {badge !== undefined && badge > 0 && (
          <span
            key={badge}
            aria-hidden="true"
            className="bump absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-pop-ink bg-surface px-1 text-[11px] font-extrabold leading-none text-text-primary dark:border-black"
          >
            {badge}
          </span>
        )}
        {attention && <span aria-hidden="true" className="soft-pulse absolute -left-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-pop-ink bg-pop-sun dark:border-black" />}
        {running && <span aria-hidden="true" className="absolute -bottom-1.5 left-1/2 h-1.5 w-4 -translate-x-1/2 rounded-full bg-pop-ink dark:bg-text-primary" />}
      </span>
      <span className={`line-clamp-2 w-full break-words text-center font-bold leading-tight text-text-primary ${dock ? 'text-[10px]' : 'text-[11.5px]'}`}>{label}</span>
    </button>
  );
}

/** An app icon for a tool. */
export function ToolIcon({ tool, onOpen, running }: { tool: ToolItem; onOpen: () => void; running?: boolean }) {
  return <AppIcon label={tool.title} Glyph={getToolGlyph(tool)} colourKey={tool.slug} onOpen={onOpen} running={running} />;
}
