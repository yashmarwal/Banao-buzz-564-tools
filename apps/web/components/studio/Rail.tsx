'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, ChevronRight, PanelLeftClose, PanelLeftOpen, Layers } from 'lucide-react';
import {
  ACTIVE_USER_CATEGORIES,
  READY_TOOLS,
  getToolsByUserCategory,
  getUserCategoryForTool,
  searchToolsSmart
} from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';
import { getToolGlyph } from '@/components/ToolGlyph';

const RAIL_COLLAPSED_KEY = 'banao_studio_rail_v1';

interface RailProps {
  activeSlug: string | null;
  recipesActive: boolean;
  initialCategory?: string | null;
  onOpenTool: (tool: ToolItem) => void;
  onOpenRecipes: () => void;
}

function readList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Pinned tools are stored by tool id (the tool page's heart button), recents by slug. */
const toolsFromIds = (ids: string[]) =>
  ids.map((id) => READY_TOOLS.find((t) => t.id === id)).filter((t): t is ToolItem => Boolean(t));
const toolsFromSlugs = (slugs: string[]) =>
  slugs.map((s) => READY_TOOLS.find((t) => t.slug === s)).filter((t): t is ToolItem => Boolean(t));

export function Rail({ activeSlug, recipesActive, initialCategory, onOpenTool, onOpenRecipes }: RailProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (initialCategory) return false; // a ?category= link must show the category it opens
    try {
      const saved = window.localStorage.getItem(RAIL_COLLAPSED_KEY);
      if (saved === '1' || saved === '0') return saved === '1';
    } catch {
      // ignore
    }
    return window.innerWidth < 1100; // small desktop: start with the compact rail
  });
  const [query, setQuery] = useState('');
  const [pinned, setPinned] = useState<ToolItem[]>([]);
  const [recent, setRecent] = useState<ToolItem[]>([]);
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => new Set(initialCategory ? [initialCategory] : []));

  useEffect(() => {
    const refreshPinned = () => setPinned(toolsFromIds(readList('banao_favourites_v1')));
    const refreshRecent = () => setRecent(toolsFromSlugs(readList('banao_recents_v1')).slice(0, 6));
    refreshPinned();
    refreshRecent();
    window.addEventListener('banao-favourites-changed', refreshPinned);
    window.addEventListener('banao-recents-changed', refreshRecent);
    return () => {
      window.removeEventListener('banao-favourites-changed', refreshPinned);
      window.removeEventListener('banao-recents-changed', refreshRecent);
    };
  }, []);

  // Keep the active tool's category open so it is easy to find its neighbours.
  useEffect(() => {
    const tool = activeSlug ? READY_TOOLS.find((t) => t.slug === activeSlug) : null;
    if (!tool) return;
    const category = getUserCategoryForTool(tool);
    setOpenCategories((prev) => (prev.has(category) ? prev : new Set(prev).add(category)));
  }, [activeSlug]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      try {
        window.localStorage.setItem(RAIL_COLLAPSED_KEY, prev ? '0' : '1');
      } catch {
        // ignore
      }
      return !prev;
    });
  };

  const toggleCategory = (id: string) =>
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const results = useMemo(() => (query.trim() ? searchToolsSmart(query, 'all', 30).map((r) => r.tool) : null), [query]);

  const renderTool = (tool: ToolItem) => {
    const Glyph = getToolGlyph(tool);
    const active = tool.slug === activeSlug;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onOpenTool(tool)}
        aria-current={active ? 'true' : undefined}
        title={collapsed ? tool.title : undefined}
        className={`flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
          active ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary hover:bg-canvas hover:text-text-primary'
        } ${collapsed ? 'justify-center' : ''}`}
      >
        <Glyph className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed && <span className="truncate">{tool.title}</span>}
        {collapsed && <span className="sr-only">{tool.title}</span>}
      </button>
    );
  };

  const renderSectionTitle = (text: React.ReactNode) => (
    <h2 className="px-2 pb-1 pt-3 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h2>
  );

  const toggle = (
    <button
      type="button"
      onClick={toggleCollapsed}
      aria-label={collapsed ? 'Expand tool library' : 'Collapse tool library'}
      title={collapsed ? 'Expand tool library' : 'Collapse tool library'}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-canvas hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
    </button>
  );

  const recipesButton = (
    <button
      type="button"
      onClick={onOpenRecipes}
      aria-current={recipesActive ? 'true' : undefined}
      title={collapsed ? 'Recipes' : undefined}
      className={`flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
        recipesActive ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary hover:bg-canvas hover:text-text-primary'
      } ${collapsed ? 'justify-center' : ''}`}
    >
      <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
      {collapsed ? <span className="sr-only">Recipes</span> : <span>Recipes</span>}
    </button>
  );

  if (collapsed) {
    const quick = [...pinned, ...recent.filter((r) => !pinned.some((p) => p.id === r.id))].slice(0, 12);
    return (
      <aside aria-label="Tool library" className="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r-2 border-pop-ink bg-surface p-2 dark:border-black">
        {toggle}
        {recipesButton}
        <div className="my-1 h-px w-full bg-border-subtle" aria-hidden="true" />
        {quick.map(renderTool)}
      </aside>
    );
  }

  return (
    <aside aria-label="Tool library" className="flex w-72 shrink-0 flex-col border-r-2 border-pop-ink bg-surface dark:border-black">
      <div className="flex items-center gap-1.5 border-b-2 border-border-subtle p-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search tools</span>
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools"
            className="toon-input h-9 w-full rounded-lg pl-8 pr-2 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
          />
        </label>
        {toggle}
      </div>

      <nav aria-label="Tools" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {results ? (
          results.length === 0 ? (
            <p className="px-2 py-4 text-[13px] font-semibold leading-snug text-text-muted">
              No tool matches &ldquo;{query.trim()}&rdquo;. Try a shorter word, like &ldquo;pdf&rdquo; or &ldquo;loan&rdquo;.
            </p>
          ) : (
            <>
              {renderSectionTitle(`${results.length} ${results.length === 1 ? 'result' : 'results'}`)}
              {results.map(renderTool)}
            </>
          )
        ) : (
          <>
            <div className="pt-2">{recipesButton}</div>

            {pinned.length > 0 && (
              <>
                {renderSectionTitle('Pinned')}
                {pinned.map(renderTool)}
              </>
            )}

            {recent.length > 0 && (
              <>
                {renderSectionTitle('Recent')}
                {recent.map(renderTool)}
              </>
            )}

            {renderSectionTitle('All tools')}
            {ACTIVE_USER_CATEGORIES.map((category) => {
              const isOpen = openCategories.has(category.id);
              return (
                <div key={category.id}>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    aria-expanded={isOpen}
                    className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] font-extrabold text-text-primary hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                    <span className="flex-1 truncate">{category.name}</span>
                    <span className="text-[11px] font-bold text-text-muted">{category.toolCount}</span>
                  </button>
                  {isOpen && (
                    <div className="ml-3 border-l-2 border-border-subtle pl-1.5">
                      {getToolsByUserCategory(category.id).map(renderTool)}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </nav>
    </aside>
  );
}
