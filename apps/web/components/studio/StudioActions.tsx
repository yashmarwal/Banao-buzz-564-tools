'use client';

import { createContext, useContext } from 'react';
import type { TrayItem, ToolLike } from '@/lib/studio/tray';

export interface StudioActions {
  /** Park results in the Tray. */
  addToTray: (items: TrayItem[]) => void;
  /** Open (or focus) a tool's tab with the item poured into its matching input. */
  sendTo: (item: TrayItem, slug: string) => void;
  /** Every tool with a form definition, for working out where an item can go. */
  tools: ToolLike[];
}

const NO_ACTIONS: StudioActions = { addToTray: () => {}, sendTo: () => {}, tools: [] };

/** Outside the Studio there is no Tray, so panels get harmless no-ops. */
export const StudioActionsContext = createContext<StudioActions>(NO_ACTIONS);

export const useStudioActions = () => useContext(StudioActionsContext);
