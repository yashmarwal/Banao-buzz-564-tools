'use client';

import React, { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { RECIPES_TAB, type StudioTab } from '@/lib/studio/workspace';
import { isEditableElement, studioShortcut } from '@/lib/studio/shortcuts';
import { openableTool } from '@/lib/studio/registry';
import { useStudioWorkspace } from '@/hooks/useStudioWorkspace';
import { Rail } from './Rail';
import { StudioActionsContext } from './StudioActions';
import { StudioEmptyState } from './StudioEmptyState';
import { TrayDrawer } from './TrayDrawer';
import { expiringSoon } from '@/lib/studio/tray';
import { PanelActiveContext } from './PanelActive';
import { TabStrip, tabDomId, panelDomId } from './TabStrip';
import { StudioToolPanel } from './StudioToolPanel';
import { RecipesPanel } from './RecipesPanel';

interface StudioShellProps {
  initialToolSlug?: string | null;
  initialCategory?: string | null;
}

const openPalette = () => window.dispatchEvent(new Event('banao:open-palette'));

/** The desktop Studio: rail, tabs, Tray drawer. State lives in useStudioWorkspace (shared with the mobile shell). */
export function StudioShell({ initialToolSlug, initialCategory }: StudioShellProps) {
  // This component only ever renders in the browser (StudioApp waits for mount), so the hook's
  // lazy localStorage read cannot cause a hydration mismatch.
  const {
    state, dispatch, trayItems, dispatchTray, trayNow, trayNotice, dismissTrayNotice, prefills, dropPrefill, tools, actions,
    openTool, openRecipes, closeTab, activeSlug
  } = useStudioWorkspace(initialToolSlug);
  const { tabs, activeId } = state;
  const [trayOpen, setTrayOpen] = useState(false);

  // Closing the Tray from inside it must not strand keyboard focus on the page body.
  const closeTray = () => {
    setTrayOpen(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-studio-tray-toggle]')?.focus());
  };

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
  }, [activeId, dispatch, closeTab]);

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
          <StudioEmptyState
            onOpenTool={openTool}
            onOpenRecipes={openRecipes}
            onSearch={openPalette}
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
              trayAttention={expiringSoon(trayItems, trayNow).length > 0}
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
                    className={`h-full ${active ? 'view-in' : ''}`}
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
        info={{ now: trayNow, notice: trayNotice, onDismissNotice: dismissTrayNotice }}
        items={trayItems}
        open={trayOpen}
        onClose={closeTray}
        onRemove={(id) => dispatchTray({ type: 'remove', id })}
        onClear={() => dispatchTray({ type: 'clear' })}
        tools={tools}
        onSendTo={actions.sendTo}
      />
      </div>
    </div>
    </StudioActionsContext.Provider>
  );
}
