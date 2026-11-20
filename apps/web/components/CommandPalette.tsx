'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, CornerDownLeft, Sparkles, Command } from 'lucide-react';
import { ALL_TOOLS, searchTools } from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { AnimatedToolIcon } from './AnimatedToolIcon';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool?: (tool: ToolItem) => void;
}

export function CommandPalette({ isOpen, onClose, onSelectTool }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = React.useMemo(() => {
    if (!query.trim()) {
      return ALL_TOOLS.slice(0, 10);
    }
    return searchTools(query).slice(0, 15);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const handleSelect = useCallback((tool: ToolItem) => {
    onClose();
    if (onSelectTool) {
      onSelectTool(tool);
    } else {
      router.push(`/tool/${tool.slug}`);
    }
  }, [onClose, onSelectTool, router]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, handleSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-100">
      <div className="w-full max-w-2xl bg-white border border-[#E2E5EB] rounded-xl shadow-enterprise-lg overflow-hidden flex flex-col max-h-[75vh] text-[#111827]">
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-[#E2E5EB] flex items-center gap-3 bg-[#F8F9FA]">
          <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search verified tools by name, category, or keyword..."
            className="w-full bg-transparent border-none text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="p-1 text-[#9CA3AF] hover:text-[#111827]">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white border border-[#E2E5EB] text-[#6B7280] shrink-0">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              No matching tools found for &quot;{query}&quot;. Try searching &quot;json&quot;, &quot;pdf&quot;, &quot;mortgage&quot;, or &quot;converter&quot;.
            </div>
          ) : (
            results.map((tool, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={tool.id}
                  onClick={() => handleSelect(tool)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#EDF5FF] text-[#0F62FE]'
                      : 'hover:bg-[#F8F9FA] text-[#111827]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AnimatedToolIcon
                      categoryId={tool.categoryId}
                      category={tool.category}
                      size="sm"
                      isHovered={isSelected}
                    />
                    <div className="truncate">
                      <div className="text-xs font-semibold truncate flex items-center gap-2">
                        <span>{tool.title}</span>
                        {tool.isOnline && (
                          <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            ONLINE
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-[#6B7280] truncate">
                        {tool.category} &bull; {tool.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {isSelected && (
                      <span className="text-[10px] font-mono text-[#0F62FE] flex items-center gap-1">
                        Select <CornerDownLeft className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div className="p-2.5 border-t border-[#E2E5EB] bg-[#F8F9FA] flex items-center justify-between text-[10px] font-mono text-[#6B7280]">
          <div className="flex items-center gap-3">
            <span>&uarr;&darr; Navigate</span>
            <span>&bull;</span>
            <span>&crarr; Run Tool</span>
            <span>&bull;</span>
            <span>ESC Close</span>
          </div>
          <div>584 Client-Side Utilities</div>
        </div>
      </div>
    </div>
  );
}
