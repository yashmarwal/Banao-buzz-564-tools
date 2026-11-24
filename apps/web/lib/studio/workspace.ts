/**
 * Studio workspace state: which tools are open as tabs, and which one is active.
 * Pure and import-free so it is unit-tested directly with node:test.
 * Only tab identity is persisted (never inputs, files or results).
 */

export const MAX_TABS = 8;
export const STUDIO_STORAGE_KEY = 'banao_studio_v1';

export type TabKind = 'tool' | 'recipes';

export interface StudioTab {
  id: string;
  kind: TabKind;
  slug?: string;
}

export interface WorkspaceState {
  tabs: StudioTab[];
  activeId: string | null;
}

export type WorkspaceAction =
  | { type: 'open'; tab: StudioTab }
  | { type: 'close'; id: string }
  | { type: 'activate'; id: string }
  | { type: 'cycle'; dir: 1 | -1 }
  | { type: 'jump'; index: number };

export const EMPTY_WORKSPACE: WorkspaceState = { tabs: [], activeId: null };

export const RECIPES_TAB: StudioTab = { id: 'recipes', kind: 'recipes' };

export function toolTab(slug: string): StudioTab {
  return { id: `tool:${slug}`, kind: 'tool', slug };
}

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'open': {
      const { tab } = action;
      if (state.tabs.some((t) => t.id === tab.id)) return { ...state, activeId: tab.id };
      let tabs = state.tabs;
      if (tabs.length >= MAX_TABS) {
        // Make room by dropping the oldest tab the user is not looking at.
        const evict = tabs.findIndex((t) => t.id !== state.activeId);
        tabs = tabs.filter((_, i) => i !== evict);
      }
      return { tabs: [...tabs, tab], activeId: tab.id };
    }

    case 'close': {
      const index = state.tabs.findIndex((t) => t.id === action.id);
      if (index === -1) return state;
      const tabs = state.tabs.filter((t) => t.id !== action.id);
      if (state.activeId !== action.id) return { tabs, activeId: state.activeId };
      const next = tabs[index] ?? tabs[index - 1] ?? null; // right neighbor, else left
      return { tabs, activeId: next ? next.id : null };
    }

    case 'activate':
      return state.tabs.some((t) => t.id === action.id) ? { ...state, activeId: action.id } : state;

    case 'cycle': {
      const n = state.tabs.length;
      if (n === 0) return state;
      const current = Math.max(0, state.tabs.findIndex((t) => t.id === state.activeId));
      return { ...state, activeId: state.tabs[(current + action.dir + n) % n].id };
    }

    case 'jump': {
      const tab = state.tabs[action.index];
      return tab && action.index >= 0 ? { ...state, activeId: tab.id } : state;
    }
  }
}

export function serializeWorkspace(state: WorkspaceState): string {
  return JSON.stringify({
    tabs: state.tabs.map((t) => (t.kind === 'tool' ? { id: t.id, kind: t.kind, slug: t.slug } : { id: t.id, kind: t.kind })),
    activeId: state.activeId
  });
}

/** Read persisted state defensively: anything malformed, stale or oversized is dropped, never thrown. */
export function restoreWorkspace(raw: string | null, isKnownSlug: (slug: string) => boolean): WorkspaceState {
  if (!raw) return EMPTY_WORKSPACE;

  let data: any;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_WORKSPACE;
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.tabs)) return EMPTY_WORKSPACE;

  const seen = new Set<string>();
  const tabs: StudioTab[] = [];
  for (const entry of data.tabs) {
    if (tabs.length >= MAX_TABS) break;
    if (!entry || typeof entry !== 'object') continue;

    let tab: StudioTab | null = null;
    if (entry.kind === 'recipes') tab = RECIPES_TAB;
    else if (entry.kind === 'tool' && typeof entry.slug === 'string' && entry.slug && isKnownSlug(entry.slug)) {
      tab = toolTab(entry.slug);
    }

    if (!tab || seen.has(tab.id)) continue;
    seen.add(tab.id);
    tabs.push(tab);
  }

  const activeId = tabs.some((t) => t.id === data.activeId)
    ? (data.activeId as string)
    : tabs.length > 0
      ? tabs[tabs.length - 1].id
      : null;
  return { tabs, activeId };
}
