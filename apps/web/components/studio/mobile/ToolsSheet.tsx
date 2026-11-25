'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, ChevronRight, Workflow } from 'lucide-react';
import {
  ACTIVE_USER_CATEGORIES,
  READY_TOOLS,
  getToolsByUserCategory,
  getUserCategoryForTool,
  searchToolsSmart
} from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Collapse } from '@/components/ui/Collapse';
import { getToolGlyph } from '@/components/ToolGlyph';
import { useToolLibrary } from '@/hooks/useToolLibrary';

interface ToolsSheetProps {
  open: boolean;
  onClose: () => void;
  /** True when opened from the search icon: the keyboard should be ready. From the Tools tab it should not. */
  focusSearch: boolean;
  initialCategory?: string | null;
  activeSlug: string | null;
  recipesActive: boolean;
  onOpenTool: (tool: ToolItem) => void;
  onOpenRecipes: () => void;
}

const rowClass =
  'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/** Browse and search all tools. Picking one opens it as a tab and closes the sheet. */
export function ToolsSheet({
  open, onClose, focusSearch, initialCategory, activeSlug, recipesActive, onOpenTool, onOpenRecipes
}: ToolsSheetProps) {
  const [query, setQuery] = useState('');
  const { pinned, recent } = useToolLibrary();
  useEffect(() => {
    if (!open) setQuery(''); // reopening starts fresh, not on the last search
  }, [open]);
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => {
    const initial = new Set<string>(initialCategory ? [initialCategory] : []);
    const current = activeSlug ? READY_TOOLS.find((t) => t.slug === activeSlug) : null;
    if (current) initial.add(getUserCategoryForTool(current));
    return initial;
  });

  const results = useMemo(() => (query.trim() ? searchToolsSmart(query, 'all', 30).map((r) => r.tool) : null), [query]);

  const toggleCategory = (id: string) =>
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const pick = (tool: ToolItem) => {
    onOpenTool(tool);
    onClose();
  };

  const toolRow = (tool: ToolItem) => {
    const Glyph = getToolGlyph(tool);
    const active = tool.slug === activeSlug;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => pick(tool)}
        aria-current={active ? 'true' : undefined}
        className={`${rowClass} ${active ? 'bg-pop-sun text-pop-ink' : 'text-text-primary active:bg-canvas'}`}
      >
        <Glyph className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="truncate">{tool.title}</span>
      </button>
    );
  };

  const sectionTitle = (text: string) => (
    <h3 className="px-3 pb-1 pt-4 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h3>
  );

  return (
    <BottomSheet open={open} onClose={onClose} title="Tools" tall initialFocus={focusSearch ? 'first' : 'none'}>
      <div className="sticky top-0 z-10 -mx-4 bg-surface px-4 pb-2 pt-1">
        <label className="relative block">
          <span className="sr-only">Search tools</span>
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${READY_TOOLS.length} tools`}
            enterKeyHint="search"
            autoComplete="off"
            className="toon-input h-12 w-full rounded-xl pl-11 pr-3 text-[16px] font-semibold text-text-primary placeholder:text-text-muted"
          />
        </label>
      </div>

      {results ? (
        results.length === 0 ? (
          <p className="px-3 py-6 text-[14px] font-semibold leading-snug text-text-muted">
            No tool matches &ldquo;{query.trim()}&rdquo;. Try a shorter word, like &ldquo;pdf&rdquo; or &ldquo;loan&rdquo;.
          </p>
        ) : (
          <div>
            {sectionTitle(`${results.length} ${results.length === 1 ? 'result' : 'results'}`)}
            <div className="stagger-in">{results.map(toolRow)}</div>
          </div>
        )
      ) : (
        <div>
          <button
            type="button"
            onClick={() => {
              onOpenRecipes();
              onClose();
            }}
            aria-current={recipesActive ? 'true' : undefined}
            className={`${rowClass} mt-1 ${recipesActive ? 'bg-pop-sun text-pop-ink' : 'text-text-primary active:bg-canvas'}`}
          >
            <Workflow className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Recipes</span>
            <span className="ml-auto text-[12px] font-semibold text-text-muted">chain tools into one pack</span>
          </button>

          {pinned.length > 0 && (
            <>
              {sectionTitle('Pinned')}
              {pinned.map(toolRow)}
            </>
          )}
          {recent.length > 0 && (
            <>
              {sectionTitle('Recent')}
              {recent.map(toolRow)}
            </>
          )}

          {sectionTitle('All tools')}
          {ACTIVE_USER_CATEGORIES.map((category) => {
            const isOpen = openCategories.has(category.id);
            return (
              <div key={category.id}>
                <button
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  aria-expanded={isOpen}
                  className={`${rowClass} font-extrabold text-text-primary active:bg-canvas`}
                >
                  <ChevronRight className={`h-5 w-5 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                  <span className="flex-1 truncate">{category.name}</span>
                  <span className="text-[12px] font-bold text-text-muted">{category.toolCount}</span>
                </button>
                <Collapse open={isOpen}>
                  <div className="ml-4 border-l-2 border-border-subtle pl-1">{getToolsByUserCategory(category.id).map(toolRow)}</div>
                </Collapse>
              </div>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}
