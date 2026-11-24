'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ToolItem } from '@banao/shared-types';
import {
  EMPTY_WORKSPACE,
  RECIPES_TAB,
  STUDIO_STORAGE_KEY,
  restoreWorkspace,
  serializeWorkspace,
  toolTab,
  workspaceReducer,
  type WorkspaceState
} from '@/lib/studio/workspace';
import { prefillFor, targetField, trayReducer, type TrayItem } from '@/lib/studio/tray';
import { openableTool, studioToolList } from '@/lib/studio/registry';
import type { StudioActions } from '@/components/studio/StudioActions';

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

/**
 * Everything the Studio remembers: open tabs (saved across reloads), the Tray (memory only) and the
 * values waiting to be poured into a tool. One implementation for the desktop and the mobile shell.
 * Only ever call this from a component that renders in the browser (the lazy initialiser reads localStorage).
 */
export function useStudioWorkspace(initialToolSlug?: string | null) {
  const [state, dispatch] = useReducer(workspaceReducer, initialToolSlug, initialWorkspace);
  const { tabs, activeId } = state;

  // Tray (memory only) and "Send to": sending opens or focuses the target tool's tab and hands it values to fill in.
  const [trayItems, dispatchTray] = useReducer(trayReducer, [] as TrayItem[]);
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
  const actions: StudioActions = useMemo(() => ({ addToTray, sendTo, tools }), [addToTray, sendTo, tools]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STUDIO_STORAGE_KEY, serializeWorkspace(state));
    } catch {
      // storage full/blocked: tabs just won't survive a reload
    }
  }, [state]);

  // A ?tool= deep link is used once. Drop it so a reload never re-opens a tab the user already closed.
  useEffect(() => {
    if (!initialToolSlug) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('tool');
    window.history.replaceState(window.history.state, '', url);
  }, [initialToolSlug]);

  // Closing a tab removes the focused element; hand focus to the newly selected tab so keyboard users aren't dropped.
  const closeTab = useCallback((id: string) => {
    dispatch({ type: 'close', id });
    requestAnimationFrame(() => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return; // a sheet is open: it keeps focus
      document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    });
  }, []);

  const activeTab = tabs.find((t) => t.id === activeId);
  const activeSlug = activeTab?.kind === 'tool' ? activeTab.slug ?? null : null;
  const openTool = useCallback((tool: ToolItem) => dispatch({ type: 'open', tab: toolTab(tool.slug) }), []);
  const openRecipes = useCallback(() => dispatch({ type: 'open', tab: RECIPES_TAB }), []);

  return {
    state,
    dispatch,
    trayItems,
    dispatchTray,
    prefills,
    dropPrefill,
    tools,
    actions,
    openTool,
    openRecipes,
    closeTab,
    activeTab,
    activeSlug
  };
}
