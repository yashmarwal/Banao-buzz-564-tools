'use client';

import React from 'react';
import Link from 'next/link';
import {
  Globe, ArrowUpRight, Heart, FileText, Image as ImageIcon, Calculator,
  ArrowLeftRight, Briefcase, Zap, Terminal, Type, Sparkles
} from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { getUserCategoryForTool, isMostSearched, UserCategoryId } from '@banao/tool-registry';
import { getToolGlyph } from './ToolGlyph';

interface ToolCardProps {
  tool: ToolItem;
  isFavorite?: boolean;
  onToggleFavorite?: (toolId: string) => void;
  /** Optional editorial rank, e.g. 1 for the most searched tool. */
  rank?: number;
}

const CATEGORY_ICONS: Record<UserCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  image: ImageIcon,
  text: Type,
  developer: Terminal,
  calculator: Calculator,
  converter: ArrowLeftRight,
  business: Briefcase,
  everyday: Sparkles
};

const CATEGORY_LABELS: Record<UserCategoryId, string> = {
  pdf: 'PDF',
  image: 'Image',
  text: 'Text',
  developer: 'Developer',
  calculator: 'Calculator',
  converter: 'Converter',
  business: 'Business',
  everyday: 'Everyday'
};

/** Chunky pastel tile per category — colour-coded, high contrast in both themes. */
const CATEGORY_TILE: Record<UserCategoryId, string> = {
  pdf: 'bg-[#FFE0D6] text-[#8A2B12]',
  image: 'bg-[#D9EEFF] text-[#0B4A7A]',
  text: 'bg-[#FFF0BF] text-[#6B4A00]',
  developer: 'bg-[#EDE2FF] text-[#46258F]',
  calculator: 'bg-[#D6F7E7] text-[#0B5D3B]',
  converter: 'bg-[#FFE3C7] text-[#7A3E00]',
  business: 'bg-[#FFE1EC] text-[#8A1F45]',
  everyday: 'bg-[#D8F5F2] text-[#0B5A56]'
};

export function ToolCard({ tool, isFavorite = false, onToggleFavorite, rank }: ToolCardProps) {
  const userCategory = getUserCategoryForTool(tool);
  const Icon = getToolGlyph(tool);
  const popular = isMostSearched(tool.slug);

  return (
    <article className="toon toon-press group relative flex h-full flex-col rounded-2xl bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-pop-ink dark:border-black ${CATEGORY_TILE[userCategory]}`}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
          {rank !== undefined && (
            <span className="font-display text-[13px] font-extrabold tabular-nums text-text-muted">
              {String(rank).padStart(2, '0')}
            </span>
          )}
          {popular && rank === undefined && (
            <span className="sticker bg-pop-sun text-[9px] uppercase text-pop-ink">Popular</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFavorite(tool.id);
              }}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isFavorite
                  ? 'text-pop-coral'
                  : 'text-text-muted hover:bg-canvas hover:text-pop-coral'
              }`}
              title={isFavorite ? 'Remove from favourites' : 'Save to favourites'}
              aria-label={isFavorite ? `Remove ${tool.title} from favourites` : `Save ${tool.title} to favourites`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-pop-coral' : ''}`} />
            </button>
          )}
          <ArrowUpRight className="h-4 w-4 text-text-muted transition-[transform,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
        </div>
      </div>

      <Link
        href={`/tool/${tool.slug}`}
        className="flex-1 rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-accent-light"
      >
        <h3 className="mb-1.5 line-clamp-2 font-display text-[16px] font-extrabold leading-snug text-text-primary transition-colors group-hover:text-accent">
          {tool.title}
        </h3>
        <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-relaxed text-text-secondary">
          {tool.description}
        </p>
      </Link>

      <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-border-subtle pt-3">
        <span className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-text-muted">
          {CATEGORY_LABELS[userCategory]}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-text-muted">
          {tool.isOnline ? (
            <>
              <Globe className="h-3.5 w-3.5" />
              Online
            </>
          ) : (
            <>
              <Zap className="h-3.5 w-3.5 text-pop-mint" />
              On device
            </>
          )}
        </span>
      </div>
    </article>
  );
}

export { CATEGORY_ICONS, CATEGORY_LABELS, CATEGORY_TILE };
