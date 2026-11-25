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
import { diffForStorage, isTrayExpired, prefillFor, targetField, trayReducer, type TrayItem } from '@/lib/studio/tray';
import { createTrayStorage, type TrayStorage } from '@/lib/studio/trayStorage';
import { useAuth } from '@/context/AuthContext';
import { openableTool, studioToolList } from '@/lib/studio/registry';
import type { StudioActions } from '@/components/studio/StudioActions';

/** What the Tray has to tell the person beyond its items. */
export interface TrayNotice {
  /** Items deleted for being older than 24 hours, since the person last dismissed this. */
  deleted: number;
  /** This browser could not keep the Tray for a later visit (storage blocked or full). */
  saveFailed: boolean;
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

/**
 * Everything the Studio remembers: open tabs and the Tray (both saved on this device across reloads; Tray items
 * for 24 hours) and the
 * values waiting to be poured into a tool. One implementation for the desktop and the mobile shell.
 * Only ever call this from a component that renders in the browser (the lazy initialiser reads localStorage).
 */
export function useStudioWorkspace(initialToolSlug?: string | null) {
  const [state, dispatch] = useReducer(workspaceReducer, initialToolSlug, initialWorkspace);
  const { tabs, activeId } = state;

  // Tray and "Send to": sending opens or focuses the target tool's tab and hands it values to fill in.
  const [trayItems, dispatchTray] = useReducer(trayReducer, [] as TrayItem[]);
  const [trayNow, setTrayNow] = useState(() => Date.now()); // ticks, so "deletes in 2 h" stays current
  const [trayNotice, setTrayNotice] = useState<TrayNotice>({ deleted: 0, saveFailed: false });
  const [trayHydrated, setTrayHydrated] = useState(false);
  const trayItemsRef = useRef(trayItems);
  trayItemsRef.current = trayItems;
  // Time is read fresh whenever the Tray changes, so a result added a moment ago shows "23 h 59 min", not a stale "24 h".
  useEffect(() => {
    setTrayNow(Date.now());
  }, [trayItems]);
  const trayStorage = useRef<TrayStorage | null>(null);
  const savedIds = useRef(new Set<string>()); // what storage holds right now
  const writeQueue = useRef<Promise<void>>(Promise.resolve()); // writes happen one after another, in order
  const { user } = useAuth();
  const hadUser = useRef(false);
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

  // Bring back what the Tray held before this page loaded. Items older than 24 hours are deleted, and we say so.
  useEffect(() => {
    const storage = createTrayStorage();
    trayStorage.current = storage;
    if (!storage) {
      setTrayNotice((n) => ({ ...n, saveFailed: true }));
      setTrayHydrated(true);
      return;
    }
    let cancelled = false;
    storage
      .loadAll()
      .then(async (stored) => {
        if (cancelled) return;
        const now = Date.now();
        const live = stored.filter((i) => !isTrayExpired(i, now));
        const dead = stored.filter((i) => isTrayExpired(i, now));
        if (dead.length > 0) {
          await storage.remove(dead.map((i) => i.id)).catch(() => {});
          setTrayNotice((n) => ({ ...n, deleted: n.deleted + dead.length }));
        }
        live.forEach((i) => savedIds.current.add(i.id));
        setTrayNow(now);
        setTrayHydrated(true);
        dispatchTray({ type: 'restore', items: live });
      })
      .catch(() => {
        if (cancelled) return;
        setTrayNotice((n) => ({ ...n, saveFailed: true }));
        setTrayHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep storage in step with the Tray. Only after the saved items have been read back, or an empty Tray
  // would wipe them.
  useEffect(() => {
    const storage = trayStorage.current;
    if (!trayHydrated || !storage) return;
    const { put, remove } = diffForStorage(savedIds.current, trayItems);
    if (put.length === 0 && remove.length === 0) return;
    put.forEach((i) => savedIds.current.add(i.id));
    remove.forEach((id) => savedIds.current.delete(id));
    writeQueue.current = writeQueue.current.then(async () => {
      try {
        await storage.put(put);
        await storage.remove(remove);
      } catch {
        put.forEach((i) => savedIds.current.delete(i.id));
        setTrayNotice((n) => ({ ...n, saveFailed: true }));
      }
    });
  }, [trayItems, trayHydrated]);

  // Delete anything past 24 hours, on a timer and whenever the tab comes back into view.
  useEffect(() => {
    const sweep = () => {
      const now = Date.now();
      setTrayNow(now);
      const dead = trayItemsRef.current.filter((i) => isTrayExpired(i, now)).length;
      if (dead > 0) {
        dispatchTray({ type: 'expire', now });
        setTrayNotice((n) => ({ ...n, deleted: n.deleted + dead }));
      }
    };
    const timer = setInterval(sweep, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') sweep();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Signing out empties the Tray, so the next person on a shared computer does not find your files.
  useEffect(() => {
    if (user) {
      hadUser.current = true;
    } else if (hadUser.current) {
      hadUser.current = false;
      dispatchTray({ type: 'clear' });
    }
  }, [user]);
  const dismissTrayNotice = useCallback(() => setTrayNotice((n) => ({ ...n, deleted: 0 })), []);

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
    trayNow,
    trayNotice,
    dismissTrayNotice,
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
