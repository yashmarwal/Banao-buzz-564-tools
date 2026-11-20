'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ACTIVE_CATEGORIES, TOTAL_READY_TOOLS_COUNT } from '@banao/tool-registry';
import type { ToolCategory } from '@banao/shared-types';
import { AnimatedToolIcon } from './AnimatedToolIcon';
import { ArrowRight } from 'lucide-react';

interface OdooCategoryGridProps {
  onSelectCategory?: (categoryId: string) => void;
}

export function OdooCategoryGrid({ onSelectCategory }: OdooCategoryGridProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div id="categories-grid" className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
            Modular Architecture
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Enterprise Category App Grid
          </h2>
        </div>
        <div className="text-xs font-mono text-[#4B5563] bg-white px-3 py-1 rounded-md border border-[#E2E5EB] shadow-enterprise">
          28 Specialised Domains &bull; {TOTAL_READY_TOOLS_COUNT} Verified In-Browser Tools
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {ACTIVE_CATEGORIES.map((cat: ToolCategory) => {
          const isHovered = hoveredId === cat.id;
          return (
            <Link
              key={cat.id}
              href={`/dashboard?category=${cat.id}`}
              onClick={() => onSelectCategory && onSelectCategory(cat.id)}
              onMouseEnter={() => setHoveredId(cat.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="group p-4 rounded-lg border border-[#E2E5EB] bg-white hover:border-[#CBD5E1] transition-all duration-150 flex flex-col justify-between hover:-translate-y-0.5 shadow-enterprise hover:shadow-enterprise-hover"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <AnimatedToolIcon
                    categoryId={cat.id}
                    category={cat.title}
                    size="lg"
                    isHovered={isHovered}
                  />
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]">
                    {cat.toolCount} tools
                  </span>
                </div>

                <h3 className="font-bold text-sm text-[#111827] group-hover:text-[#0F62FE] transition-colors mb-1">
                  {cat.title}
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F1F3F7] flex items-center justify-between text-xs text-[#0F62FE] font-medium">
                <span>Explore App Suite</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
