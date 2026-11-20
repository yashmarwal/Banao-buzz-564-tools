'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Globe, Zap, ArrowUpRight, Heart, FileText, Image as ImageIcon, Calculator, ArrowLeftRight, Briefcase, Smile } from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { getUserCategoryForTool, UserCategoryId } from '@banao/tool-registry';

interface ToolCardProps {
  tool: ToolItem;
  isFavorite?: boolean;
  onToggleFavorite?: (toolId: string) => void;
}

const CATEGORY_ICONS: Record<UserCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  image: ImageIcon,
  converter: ArrowLeftRight,
  calculator: Calculator,
  professional: Briefcase,
  fun: Smile
};

const CATEGORY_COLORS: Record<UserCategoryId, { bg: string; text: string; border: string }> = {
  pdf: { bg: 'bg-red-50 dark:bg-red-950/40', text: 'text-red-700 dark:text-red-400', border: 'border-red-200 dark:border-red-900/40' },
  image: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-900/40' },
  converter: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-900/40' },
  calculator: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-900/40' },
  professional: { bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-900/40' },
  fun: { bg: 'bg-pink-50 dark:bg-pink-950/40', text: 'text-pink-700 dark:text-pink-400', border: 'border-pink-200 dark:border-pink-900/40' }
};

export function ToolCard({ tool, isFavorite = false, onToggleFavorite }: ToolCardProps) {
  const userCategory = getUserCategoryForTool(tool);
  const Icon = CATEGORY_ICONS[userCategory] || Zap;
  const badgeTheme = CATEGORY_COLORS[userCategory] || { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200' };

  return (
    <div className="group relative rounded-2xl border border-border-subtle bg-surface hover:border-border-strong p-5 transition-all duration-200 flex flex-col justify-between hover:shadow-lg hover:-translate-y-0.5">
      <div>
        {/* Top Header with Category Badge & Favourite Heart */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${badgeTheme.bg} ${badgeTheme.border}`}>
              <Icon className={`w-4 h-4 ${badgeTheme.text}`} />
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${badgeTheme.bg} ${badgeTheme.text} ${badgeTheme.border}`}>
              {userCategory}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {tool.isOnline ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/40">
                <Globe className="w-2.5 h-2.5" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900/40">
                <Zap className="w-2.5 h-2.5" /> Device
              </span>
            )}

            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleFavorite(tool.id);
                }}
                className="p-1.5 rounded-lg hover:bg-canvas transition-colors text-text-muted hover:text-red-500 cursor-pointer"
                title={isFavorite ? 'Remove from favourites' : 'Save to favourites'}
                aria-label={isFavorite ? `Remove ${tool.title} from favourites` : `Save ${tool.title} to favourites`}
              >
                <Heart className={`w-4 h-4 transition-transform active:scale-125 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Title & One-line Plain Explanation */}
        <Link href={`/tool/${tool.slug}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg">
          <h3 className="font-bold text-sm sm:text-base text-text-primary group-hover:text-accent transition-colors mb-1.5 line-clamp-1">
            {tool.title}
          </h3>
          <p className="text-xs sm:text-sm text-text-secondary line-clamp-2 leading-relaxed">
            {tool.description}
          </p>
        </Link>
      </div>

      {/* Bottom Action Link */}
      <div className="mt-4 pt-3.5 border-t border-border-subtle flex items-center justify-between text-xs">
        <span className="text-[11px] text-text-muted">
          {tool.isOnline ? 'Online API • Encrypted' : 'Runs on your device • Private'}
        </span>
        <Link
          href={`/tool/${tool.slug}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:text-accent-hover transition-colors group-hover:translate-x-0.5 transition-transform"
        >
          <span>Use Tool</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
