'use client';

import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Search, Layers } from 'lucide-react';
import { READY_TOOLS, getToolBySlug } from '@banao/tool-registry';
import { getToolDefinition } from '@banao/tool-engines';
import type { ToolItem } from '@banao/shared-types';
import { Navbar } from '@/components/Navbar';
import { getToolGlyph } from '@/components/ToolGlyph';
import {
  EMPTY_WORKSPACE,
  RECIPES_TAB,
  STUDIO_STORAGE_KEY,
  restoreWorkspace,
  serializeWorkspace,
  toolTab,
  workspaceReducer,
  type StudioTab,
  type WorkspaceState
} from '@/lib/studio/workspace';
import { isEditableElement, studioShortcut } from '@/lib/studio/shortcuts';
import {
  prefillFor,
  targetField,
  trayReducer,
  type ToolLike,
  type TrayItem
} from '@/lib/studio/tray';
import { Rail } from './Rail';
import { StudioActionsContext } from './StudioActions';
import { TrayDrawer } from './TrayDrawer';
import { PanelActiveContext } from './PanelActive';
import { TabStrip, tabDomId, panelDomId } from './TabStrip';
import { StudioToolPanel } from './StudioToolPanel';
import { RecipesPanel } from './RecipesPanel';

interface StudioShellProps {
  initialToolSlug?: string | null;
  initialCategory?: string | null;
}

/** Tools worth showing first to someone with nothing open. Missing slugs are skipped. */
const STARTER_SLUGS = ['pdf-merger', 'pdf-compressor', 'image-compressor', 'percentage-calculator', 'qr-code-generator'];

// The registry hands back a fresh object for a couple of tools on every lookup. A new object makes
// useToolSession think the tool changed and reset its inputs, so keep one stable object per slug.
const toolCache = new Map<string, ToolItem | null>();
const openableTool = (slug: string): ToolItem | null => {
  if (!toolCache.has(slug)) {
    const tool = getToolBySlug(slug);
    toolCache.set(slug, tool && tool.status !== 'hidden' ? tool : null);
  }
  return toolCache.get(slug) ?? null;
};

// Every tool that has a form definition, used to work out where a Tray item can be sent.
let toolListCache: ToolLike[] | null = null;
function studioToolList(): ToolLike[] {
  if (!toolListCache) {
    toolListCache = READY_TOOLS
      .map((t) => ({ slug: t.slug, title: t.title, inputs: getToolDefinition(t.slug)?.inputs ?? [] }))
      .filter((t) => t.inputs.length > 0);
  }
  return toolListCache;
}

function initialWorkspace(initialToolSlug?: string | null): WorkspaceState {
  let state = EMPTY_WORKSPACE;
  try {
    state = restoreWorkspace(window.localStorage.getItem(STUDIO_STORAGE_KEY), (slug) => openableTool(slug) !== null);
  } catch {
    // storage blocked: start empty
  }
  if (initialToolSlug && openableTool(initialToolSlug)) {
    state = workspaceReducer(state, { type: 'open', tab: toolTab(initialToolSlug) });
  }
  return state;
}

function readRecentTools(): ToolItem[] {
  try {
    const slugs: unknown = JSON.parse(window.localStorage.getItem('banao_recents_v1') || '[]');
    if (!Array.isArray(slugs)) return [];
    return slugs.map((s) => (typeof s === 'string' ? openableTool(s) : null)).filter((t): t is ToolItem => t !== null).slice(0, 6);
  } catch {
    return [];
  }
}

const openPalette = () => window.dispatchEvent(new Event('banao:open-palette'));

function EmptyState({
  onOpenTool,
  onOpenRecipes,
  trayCount,
  onOpenTray
}: {
  onOpenTool: (tool: ToolItem) => void;
  onOpenRecipes: () => void;
  trayCount: number;
  onOpenTray: () => void;
}) {
  const recents = useMemo(readRecentTools, []);
  const starters = useMemo(
    () => STARTER_SLUGS.map(openableTool).filter((t): t is ToolItem => t !== null),
    []
  );

  const renderToolButton = (tool: ToolItem) => {
    const Glyph = getToolGlyph(tool);
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onOpenTool(tool)}
        className="flex min-h-11 items-center gap-2.5 rounded-xl border-2 border-border-strong bg-surface px-3 text-left text-[13px] font-bold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Glyph className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <span className="truncate">{tool.title}</span>
      </button>
    );
  };

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-6">
      <div className="w-full max-w-xl text-center">
        <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight text-text-primary">
          Nothing open yet
        </h1>
        <p className="mt-2 text-[14px] font-semibold text-text-secondary">
          Open a tool to start. Keep several open as tabs and switch without losing your work.
        </p>

        <button
          type="button"
          onClick={openPalette}
          className="toon-sm toon-press mx-auto mt-5 flex min-h-12 w-full max-w-md items-center gap-3 rounded-xl bg-surface px-4 text-left text-[14px] font-bold text-text-muted"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">Search tools</span>
          <kbd className="rounded-md border-2 border-border-strong px-1.5 py-0.5 text-[11px] font-extrabold text-text-secondary">Ctrl K</kbd>
        </button>

        {recents.length > 0 && (
          <section className="mt-7 text-left" aria-label="Recent tools">
            <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">Pick up where you left off</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {recents.map(renderToolButton)}
            </div>
          </section>
        )}

        <section className="mt-7 text-left" aria-label="Popular tools">
          <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">Popular starting points</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {starters.map(renderToolButton)}
          </div>
        </section>

        <button
          type="button"
          onClick={onOpenRecipes}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          Open Recipes: chain tools into one finished pack
        </button>

        {/* With every tab closed there is no tab strip, so keep parked results reachable from here. */}
        {trayCount > 0 && (
          <div>
            <button
              type="button"
              onClick={onOpenTray}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-border-strong bg-surface px-4 text-[13px] font-extrabold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Open Tray ({trayCount})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function StudioShell({ initialToolSlug, initialCategory }: StudioShellProps) {
  // This component only ever renders in the browser (StudioApp waits for mount), so reading
  // localStorage in the lazy initializer cannot cause a hydration mismatch.
  const [state, dispatch] = useReducer(workspaceReducer, initialToolSlug, initialWorkspace);
  const { tabs, activeId } = state;

  // Tray (memory only) and "Send to": sending opens or focuses the target tool's tab and hands it values to fill in.
  const [trayItems, dispatchTray] = useReducer(trayReducer, [] as TrayItem[]);
  const [trayOpen, setTrayOpen] = useState(false);
  const [prefills, setPrefills] = useState<Record<string, { token: number; values: Record<string, any> }>>({});
  const prefillCounter = useRef(0);
  const tools = useMemo(studioToolList, []);

  const addToTray = useCallback((items: TrayItem[]) => dispatchTray({ type: 'add', items }), []);
  const sendTo = useCallback(
    (item: TrayItem, slug: string) => {
      const target = tools.find((t) => t.slug === slug);
      const field = target ? targetField(item, target.inputs) : null;
      if (!target || !field) return;
      const token = ++prefillCounter.current;
      setPrefills((prev) => ({ ...prev, [toolTab(slug).id]: { token, values: prefillFor(item, field) } }));
      dispatch({ type: 'open', tab: toolTab(slug) });
    },
    [tools]
  );
  // Once a prefill has been applied it is dropped: reopening that tool later starts empty, and the sent bytes are freed.
  const dropPrefill = useCallback((tabId: string) => {
    setPrefills((prev) => {
      if (!(tabId in prev)) return prev;
      const next = { ...prev };
      delete next[tabId];
      return next;
    });
  }, []);

  // Closing the Tray from inside it must not strand keyboard focus on the page body.
  const closeTray = () => {
    setTrayOpen(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-studio-tray-toggle]')?.focus());
  };
  const actions = useMemo(() => ({ addToTray, sendTo, tools }), [addToTray, sendTo, tools]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STUDIO_STORAGE_KEY, serializeWorkspace(state));
    } catch {
      // storage full/blocked: tabs just won't survive a reload
    }
  }, [state]);

  // Closing a tab removes the focused element; hand focus to the newly selected tab so keyboard users aren't dropped.
  const closeTab = (id: string) => {
    dispatch({ type: 'close', id });
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
  };

  // A ?tool= deep link is used once. Drop it so a reload never re-opens a tab the user already closed.
  useEffect(() => {
    if (!initialToolSlug) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('tool');
    window.history.replaceState(window.history.state, '', url);
  }, [initialToolSlug]);

  // Alt+1…8 jump to a tab, Alt+W closes the active one. lib/studio/shortcuts.ts decides when they may
  // fire (never while typing, composing, repeating or with a dialog open).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const action = studioShortcut(e, {
        editable: isEditableElement(e.target as HTMLElement | null),
        dialogOpen: Boolean(document.querySelector('[role="dialog"], [aria-modal="true"]'))
      });
      if (!action) return;
      if (action.type === 'jump') {
        e.preventDefault();
        dispatch({ type: 'jump', index: action.index });
      } else if (activeId) {
        e.preventDefault();
        closeTab(activeId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId]);

  const activeTab = tabs.find((t) => t.id === activeId);
  const activeSlug = activeTab?.kind === 'tool' ? activeTab.slug ?? null : null;
  const openTool = (tool: ToolItem) => dispatch({ type: 'open', tab: toolTab(tool.slug) });
  const openRecipes = () => dispatch({ type: 'open', tab: RECIPES_TAB });
  const titleFor = (tab: StudioTab) => (tab.kind === 'recipes' ? 'Recipes' : openableTool(tab.slug || '')?.title ?? tab.slug ?? 'Tool');

  return (
    <StudioActionsContext.Provider value={actions}>
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-text-primary">
      <Navbar onSelectTool={openTool} />

      <div className="flex min-h-0 flex-1">
      <Rail
        activeSlug={activeSlug}
        recipesActive={activeId === RECIPES_TAB.id}
        initialCategory={initialCategory}
        onOpenTool={openTool}
        onOpenRecipes={openRecipes}
      />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {tabs.length === 0 ? (
          <EmptyState
            onOpenTool={openTool}
            onOpenRecipes={openRecipes}
            trayCount={trayItems.length}
            onOpenTray={() => setTrayOpen(true)}
          />
        ) : (
          <>
            <TabStrip
              tabs={tabs}
              activeId={activeId}
              titleFor={titleFor}
              onActivate={(id) => dispatch({ type: 'activate', id })}
              onClose={closeTab}
              onNew={openPalette}
              trayCount={trayItems.length}
              trayOpen={trayOpen}
              onToggleTray={() => setTrayOpen((v) => !v)}
            />
            <div className="min-h-0 flex-1">
              {tabs.map((tab) => {
                const active = tab.id === activeId;
                const tool = tab.kind === 'tool' ? openableTool(tab.slug || '') : null;
                return (
                  <div
                    key={tab.id}
                    role="tabpanel"
                    id={panelDomId(tab)}
                    aria-labelledby={tabDomId(tab)}
                    hidden={!active}
                    className="h-full"
                  >
                    <PanelActiveContext.Provider value={active}>
                      {tab.kind === 'recipes' ? <RecipesPanel /> : tool ? <StudioToolPanel tool={tool} active={active} prefill={prefills[tab.id]} onPrefillApplied={() => dropPrefill(tab.id)} /> : null}
                    </PanelActiveContext.Provider>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
      <TrayDrawer
        items={trayItems}
        open={trayOpen}
        onClose={closeTray}
        onRemove={(id) => dispatchTray({ type: 'remove', id })}
        onClear={() => dispatchTray({ type: 'clear' })}
        tools={tools}
        onSendTo={sendTo}
      />
      </div>
    </div>
    </StudioActionsContext.Provider>
  );
}
