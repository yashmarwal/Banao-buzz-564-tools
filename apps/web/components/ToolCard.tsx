'use client';

import React from 'react';
import Link from 'next/link';
import { Globe, Zap, ArrowUpRight, Star } from 'lucide-react';
import { ToolItem } from '@banao/shared-types';

interface ToolCardProps {
  tool: ToolItem;
  isFavorite?: boolean;
  onToggleFavorite?: (toolId: string) => void;
}

export function ToolCard({ tool, isFavorite = false, onToggleFavorite }: ToolCardProps) {
  return (
    <div className="group relative rounded-lg border border-zinc-800 bg-[#0c0c0e] hover:border-zinc-700 hover:bg-zinc-900/60 p-4 transition-all duration-150 flex flex-col justify-between hover:-translate-y-0.5">
      <div>
        {/* Top Meta Bar */}
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
            {tool.category}
          </span>
          <div className="flex items-center gap-1.5">
            {tool.isOnline ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400">
                <Globe className="w-2.5 h-2.5" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400">
                <Zap className="w-2.5 h-2.5" /> In-Browser
              </span>
            )}

            {onToggleFavorite && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleFavorite(tool.id);
                }}
                className={`p-1 rounded hover:bg-zinc-800 transition-colors ${
                  isFavorite ? 'text-amber-400' : 'text-zinc-600 hover:text-zinc-400'
                }`}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-amber-400' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Title & Description */}
        <Link href={`/tool/${tool.slug}`} className="block">
          <h3 className="font-semibold text-sm text-white group-hover:text-[#ff4400] transition-colors mb-1.5 line-clamp-1">
            {tool.title}
          </h3>
          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
            {tool.description}
          </p>
        </Link>
      </div>

      {/* Bottom Action Footer */}
      <div className="mt-4 pt-3 border-t border-zinc-900 flex items-center justify-between">
        <span className="text-[11px] font-mono text-zinc-500">
          Zero data retained
        </span>
        <Link
          href={`/tool/${tool.slug}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 group-hover:text-white transition-colors"
        >
          <span>Open Tool</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#ff4400] transition-colors" />
        </Link>
      </div>
    </div>
  );
}
