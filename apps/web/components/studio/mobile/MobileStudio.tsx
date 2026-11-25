'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { RECIPES_TAB, type StudioTab } from '@/lib/studio/workspace';
import { openableTool } from '@/lib/studio/registry';
import { expiringSoon } from '@/lib/studio/tray';
import { useStudioWorkspace } from '@/hooks/useStudioWorkspace';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';
import { StudioActionsContext } from '@/components/studio/StudioActions';
import { StudioEmptyState } from '@/components/studio/StudioEmptyState';
import { PanelActiveContext } from '@/components/studio/PanelActive';
import { RecipesPanel } from '@/components/studio/RecipesPanel';
import { MobileToolPanel } from './MobileToolPanel';
import { SwitcherButton } from './SwitcherButton';
import { SwitcherSheet } from './SwitcherSheet';
import { ToolsSheet } from './ToolsSheet';
import { TraySheet } from './TraySheet';
import { MeSheet } from './MeSheet';

export type MobileSheetId = 'switcher' | 'tools' | 'tray' | 'me';

interface MobileStudioProps {
  initialToolSlug?: string | null;
  initialCategory?: string | null;
}

/**
 * The Studio on a phone. One fixed-height column: a slim header, the open tool, and a single bottom bar with the
 * tools-menu button beside the main action. The menu (open tools, recents, search, Tray, settings) is one popup,
 * so the screen stays free for the tool itself.
 */
export function MobileStudio({ initialToolSlug, initialCategory }: MobileStudioProps) {
  const {
    state, dispatch, trayItems, dispatchTray, trayNow, trayNotice, dismissTrayNotice, prefills, dropPrefill, tools, actions,
    openTool, openRecipes, closeTab, activeTab, activeSlug
  } = useStudioWorkspace(initialToolSlug);
  const { tabs, activeId } = state;

  // A ?category= link with nothing open lands in the Tools sheet with that category expanded.
  const [sheet, setSheet] = useState<MobileSheetId | null>(() => (initialCategory && !initialToolSlug && state.tabs.length === 0 ? 'tools' : null));
  const [focusSearch, setFocusSearch] = useState(false);

  const openSheet = (next: MobileSheetId, search = false) => {
    setFocusSearch(search);
    setSheet(next);
  };
  const closeSheet = () => setSheet(null);

  const titleFor = (tab: StudioTab) => (tab.kind === 'recipes' ? 'Recipes' : openableTool(tab.slug || '')?.title ?? tab.slug ?? 'Tool');
  const categoryFor = (tab: StudioTab) => (tab.kind === 'recipes' ? 'Chain tools into one pack' : openableTool(tab.slug || '')?.category ?? '');
  const activeTool = activeTab?.kind === 'tool' ? openableTool(activeTab.slug || '') : null;
  const headerTitle = activeTab ? titleFor(activeTab) : 'Buzz Studio';
  const headerKicker = activeTab ? categoryFor(activeTab) : 'Every tool in one place';
  const trayExpiring = expiringSoon(trayItems, trayNow).length;
  const openMenu = () => openSheet('switcher');

  return (
    <StudioActionsContext.Provider value={actions}>
      <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-text-primary">
        {/* While a sheet is open the page behind it is inert: not focusable, not tappable, not read out. */}
        <div inert={sheet !== null} className="flex min-h-0 flex-1 flex-col">
          <header
            className="flex shrink-0 items-center gap-1 border-b-2 border-pop-ink bg-surface pl-4 pr-1.5 dark:border-black"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <div className="min-w-0 flex-1 py-2">
              <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-text-muted">{headerKicker}</p>
              <h1 className="truncate font-display text-[18px] font-extrabold leading-tight text-text-primary">{headerTitle}</h1>
            </div>
            {activeTool && <FavouriteButton toolId={activeTool.id} toolTitle={activeTool.title} iconOnly />}
          </header>

          <main className="min-h-0 flex-1">
            {tabs.length === 0 ? (
              <StudioEmptyState
                onOpenTool={openTool}
                onOpenRecipes={openRecipes}
                onSearch={() => openSheet('tools', true)}
                trayCount={trayItems.length}
                onOpenTray={() => openSheet('tray')}
              />
            ) : (
              tabs.map((tab) => {
                const isActive = tab.id === activeId;
                const tool = tab.kind === 'tool' ? openableTool(tab.slug || '') : null;
                return (
                  <div key={tab.id} role="region" aria-label={titleFor(tab)} hidden={!isActive} className={`h-full ${isActive ? 'view-in' : ''}`}>
                    <PanelActiveContext.Provider value={isActive}>
                      {tab.kind === 'recipes' ? (
                        <RecipesPanel />
                      ) : tool ? (
                        <MobileToolPanel
                          tool={tool}
                          active={isActive && sheet === null}
                          prefill={prefills[tab.id]}
                          onPrefillApplied={() => dropPrefill(tab.id)}
                          tabCount={tabs.length}
                          attention={trayExpiring > 0}
                          onOpenSwitcher={openMenu}
                        />
                      ) : null}
                    </PanelActiveContext.Provider>
                  </div>
                );
              })
            )}
          </main>

          {/* Tool tabs carry the menu button in their own action bar; with nothing open (or on Recipes) it sits here. */}
          {(tabs.length === 0 || activeTab?.kind === 'recipes') && (
            <div className="flex shrink-0 items-center gap-2 border-t-2 border-pop-ink bg-canvas p-2.5 dark:border-black" style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}>
              <SwitcherButton count={tabs.length} attention={trayExpiring > 0} onOpen={openMenu} />
              <button
                type="button"
                onClick={() => openSheet('tools', true)}
                className="toon-press flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-pop-ink bg-accent px-4 font-display text-[14px] font-extrabold text-white shadow-toon-sm dark:border-black"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                Find a tool
              </button>
            </div>
          )}
        </div>

        <SwitcherSheet
          open={sheet === 'switcher'}
          onClose={closeSheet}
          tabs={tabs}
          activeId={activeId}
          titleFor={titleFor}
          categoryFor={categoryFor}
          onActivate={(id) => dispatch({ type: 'activate', id })}
          onCloseTab={closeTab}
          onOpenTool={openTool}
          onFind={() => openSheet('tools', true)}
          onOpenRecipes={() => {
            openRecipes();
            closeSheet();
          }}
          trayCount={trayItems.length}
          trayExpiring={trayExpiring}
          onOpenTray={() => openSheet('tray')}
          onOpenMe={() => openSheet('me')}
        />
        <ToolsSheet
          open={sheet === 'tools'}
          onClose={closeSheet}
          focusSearch={focusSearch}
          initialCategory={initialCategory}
          activeSlug={activeSlug}
          recipesActive={activeId === RECIPES_TAB.id}
          onOpenTool={openTool}
          onOpenRecipes={openRecipes}
        />
        <TraySheet
          open={sheet === 'tray'}
          onClose={closeSheet}
          items={trayItems}
          tools={tools}
          onRemove={(id) => dispatchTray({ type: 'remove', id })}
          onClear={() => dispatchTray({ type: 'clear' })}
          info={{ now: trayNow, notice: trayNotice, onDismissNotice: dismissTrayNotice }}
          onSendTo={actions.sendTo}
        />
        <MeSheet open={sheet === 'me'} onClose={closeSheet} />
      </div>
    </StudioActionsContext.Provider>
  );
}
