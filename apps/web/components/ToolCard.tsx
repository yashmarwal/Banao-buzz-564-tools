'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Globe, Zap, ArrowUpRight, Star } from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { AnimatedToolIcon } from './AnimatedToolIcon';

interface ToolCardProps {
  tool: ToolItem;
  isFavorite?: boolean;
  onToggleFavorite?: (toolId: string) => void;
}

export function ToolCard({ tool, isFavorite = false, onToggleFavorite }: ToolCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative rounded-lg border border-[#E2E5EB] bg-white hover:border-[#CBD5E1] p-4 transition-all duration-150 flex flex-col justify-between hover:-translate-y-0.5 shadow-enterprise hover:shadow-enterprise-hover"
    >
      <div>
        {/* Top Header with Color-Coded Animated Badge */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <AnimatedToolIcon
            categoryId={tool.categoryId}
            category={tool.category}
            size="md"
            isHovered={isHovered}
          />
          
          <div className="flex items-center gap-1.5">
            {tool.isOnline ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                <Globe className="w-2.5 h-2.5" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                <Zap className="w-2.5 h-2.5" /> Local WASM
              </span>
            )}

            {onToggleFavorite && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleFavorite(tool.id);
                }}
                className={`p-1 rounded hover:bg-zinc-100 transition-colors ${
                  isFavorite ? 'text-amber-500' : 'text-zinc-400 hover:text-zinc-600'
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
          <h3 className="font-semibold text-sm text-[#111827] group-hover:text-[#0F62FE] transition-colors mb-1 line-clamp-1">
            {tool.title}
          </h3>
          <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
            {tool.description}
          </p>
        </Link>
      </div>

      {/* Bottom Action Footer */}
      <div className="mt-4 pt-3 border-t border-[#F1F3F7] flex items-center justify-between text-xs">
        <span className="text-[11px] font-mono text-[#6B7280]">
          {tool.category}
        </span>
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard?tool=${tool.slug}`}
            className="text-[11px] font-medium text-[#6B7280] hover:text-[#0F62FE] transition-colors"
            title="Open in Workstation"
          >
            Workstation
          </Link>
          <Link
            href={`/tool/${tool.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F62FE] hover:text-[#0353E9] transition-colors"
          >
            <span>Open Tool</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#0F62FE] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
