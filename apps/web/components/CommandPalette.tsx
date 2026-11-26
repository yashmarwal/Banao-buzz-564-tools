'use client';

import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, CornerDownLeft, Sparkles, FileText, Image as ImageIcon, Calculator, ArrowLeftRight, Briefcase, Terminal, Type, Zap } from 'lucide-react';
import { READY_TOOLS, searchToolsSmart, getUserCategoryForTool, UserCategoryId, SearchMatchResult } from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { getToolGlyph } from './ToolGlyph';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool?: (tool: ToolItem) => void;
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

const CATEGORY_COLORS: Record<UserCategoryId, { bg: string; text: string; border: string }> = {
  pdf: { bg: 'bg-red-50 dark:bg-red-950/40', text: 'text-red-700 dark:text-red-300', border: 'border-red-200 dark:border-red-800/50' },
  image: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800/50' },
  text: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800/50' },
  developer: { bg: 'bg-indigo-50 dark:bg-indigo-950/40', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800/50' },
  calculator: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800/50' },
  converter: { bg: 'bg-teal-50 dark:bg-teal-950/40', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800/50' },
  business: { bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800/50' },
  everyday: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800/50' }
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

export function CommandPalette({ isOpen, onClose, onSelectTool }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const searchResults: SearchMatchResult[] = React.useMemo(() => {
    return searchToolsSmart(query, 'all', 20);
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
        setSelectedIndex((prev) => (searchResults.length ? (prev + 1) % searchResults.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (searchResults.length ? (prev - 1 + searchResults.length) % searchResults.length : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (searchResults[selectedIndex]) {
          handleSelect(searchResults[selectedIndex].tool);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, searchResults, selectedIndex, handleSelect, onClose]);

  const { mounted, closing } = useDelayedUnmount(isOpen);
  if (!mounted) return null;

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/60 backdrop-blur-sm ${closing ? 'backdrop-out' : 'backdrop-in'}`}
      inert={closing}
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-2xl bg-surface border border-border-subtle rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] text-text-primary ${closing ? 'palette-out' : 'palette-in'}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-border-subtle flex items-center gap-3 bg-canvas/60">
          <Search className="w-5 h-5 text-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type any tool, task, or keyword (e.g. 'emi', 'compress photo', 'pdf join')..."
            className="w-full bg-transparent border-none text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            aria-label="Search all ready tools"
          />
          {query && (
            <button 
              onClick={() => setQuery('')} 
              className="p-1 text-text-muted hover:text-text-primary rounded-md"
              aria-label="Clear query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="px-2 py-0.5 text-[11px] font-mono rounded-md bg-surface border border-border-subtle text-text-muted shrink-0 shadow-sm">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {searchResults.length === 0 ? (
            <div className="p-12 text-center text-sm text-text-muted space-y-2">
              <p>No tools matched &quot;{query}&quot;.</p>
              <p className="text-xs">Try everyday terms like <span className="font-semibold text-text-primary">emi</span>, <span className="font-semibold text-text-primary">compress photo</span>, <span className="font-semibold text-text-primary">pdf join</span>, or <span className="font-semibold text-text-primary">qr</span>.</p>
            </div>
          ) : (
            searchResults.map((item, idx) => {
              const { tool, userCategory } = item;
              const isSelected = idx === selectedIndex;
              const Icon = getToolGlyph(tool);
              const badgeTheme = CATEGORY_COLORS[userCategory] || { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300' };

              return (
                <div
                  key={tool.id}
                  onClick={() => handleSelect(tool)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-xl flex items-center justify-between cursor-pointer transition-colors duration-100 ${
                    isSelected
                      ? 'bg-accent/10 border-accent/30 text-accent dark:bg-accent/20'
                      : 'hover:bg-canvas text-text-primary'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${badgeTheme.bg} ${badgeTheme.border}`}>
                      <Icon className={`w-4 h-4 ${badgeTheme.text}`} />
                    </div>
                    <div className="truncate">
                      <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-2">
                        <span className={isSelected ? 'text-accent font-bold' : 'text-text-primary'}>
                          {tool.title}
                        </span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${badgeTheme.bg} ${badgeTheme.text} ${badgeTheme.border}`}>
                          {CATEGORY_LABELS[userCategory] || userCategory}
                        </span>
                      </div>
                      <div className="text-xs text-text-muted truncate mt-0.5">
                        {tool.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {isSelected && (
                      <span className="text-xs font-semibold text-accent flex items-center gap-1">
                        Open <CornerDownLeft className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div className="flex items-center justify-between gap-3 border-t border-border-subtle bg-canvas/40 p-3 text-xs text-text-muted">
          <div className="hidden items-center gap-3 sm:flex">
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[10px]">&uarr;&darr;</kbd> Navigate</span>
            <span>&bull;</span>
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[10px]">&crarr;</kbd> Open</span>
            <span>&bull;</span>
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[10px]">ESC</kbd> Close</span>
          </div>
          <div className="whitespace-nowrap font-medium text-text-primary">
            {READY_TOOLS.length} Ready Tools
          </div>
        </div>
      </div>
    </div>
  );
}
