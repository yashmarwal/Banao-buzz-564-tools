'use client';

import { useEffect, useState } from 'react';
import { READY_TOOLS } from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';

function readList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Pinned tools are stored by tool id (the heart button), recents by slug. */
const toolsFromIds = (ids: string[]) =>
  ids.map((id) => READY_TOOLS.find((t) => t.id === id)).filter((t): t is ToolItem => Boolean(t));
const toolsFromSlugs = (slugs: string[]) =>
  slugs.map((s) => READY_TOOLS.find((t) => t.slug === s)).filter((t): t is ToolItem => Boolean(t));

/** The person's pinned and recently used tools, kept fresh when either list changes anywhere in the app. */
export function useToolLibrary(): { pinned: ToolItem[]; recent: ToolItem[] } {
  const [pinned, setPinned] = useState<ToolItem[]>([]);
  const [recent, setRecent] = useState<ToolItem[]>([]);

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

  return { pinned, recent };
}
