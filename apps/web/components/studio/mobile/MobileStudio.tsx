'use client';

import React, { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { RECIPES_TAB, type StudioTab } from '@/lib/studio/workspace';
import { openableTool } from '@/lib/studio/registry';
import { useStudioWorkspace } from '@/hooks/useStudioWorkspace';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';
import { StudioActionsContext } from '@/components/studio/StudioActions';
import { StudioEmptyState } from '@/components/studio/StudioEmptyState';
import { PanelActiveContext } from '@/components/studio/PanelActive';
import { RecipesPanel } from '@/components/studio/RecipesPanel';
import { MobileNav, type MobileSheetId } from './MobileNav';
import { MobileToolPanel } from './MobileToolPanel';
import { ToolsSheet } from './ToolsSheet';
import { TabsSheet } from './TabsSheet';
import { TraySheet } from './TraySheet';
import { MeSheet } from './MeSheet';

interface MobileStudioProps {
  initialToolSlug?: string | null;
  initialCategory?: string | null;
}

/**
 * The Studio on a phone. One fixed-height column (header, the open tool, bottom nav) in normal flow, so
 * nothing is ever covered and only the tool's own pane scrolls. Everything else is a sheet.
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

  return (
    <StudioActionsContext.Provider value={actions}>
      <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-text-primary">
        {/* While a sheet is open the page behind it is inert: not focusable, not tappable, not read out. */}
        <div inert={sheet !== null} className="flex min-h-0 flex-1 flex-col">
          <header
            className="flex shrink-0 items-center gap-1 border-b-2 border-pop-ink bg-surface px-2 dark:border-black"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <button
              type="button"
              onClick={() => openSheet('tabs')}
              aria-haspopup="dialog"
              aria-label={`${headerTitle}. Switch tool`}
              className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10.5px] font-bold uppercase tracking-wider text-text-muted">{headerKicker}</span>
                <h1 className="truncate font-display text-[18px] font-extrabold leading-tight text-text-primary">{headerTitle}</h1>
              </span>
              <ChevronDown className="h-5 w-5 shrink-0 text-text-secondary" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => openSheet('tools', true)}
              aria-haspopup="dialog"
              aria-label="Search tools"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-primary active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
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
                const active = tab.id === activeId;
                const tool = tab.kind === 'tool' ? openableTool(tab.slug || '') : null;
                return (
                  <div key={tab.id} role="region" aria-label={titleFor(tab)} hidden={!active} className="h-full">
                    <PanelActiveContext.Provider value={active}>
                      {tab.kind === 'recipes' ? (
                        <RecipesPanel />
                      ) : tool ? (
                        <MobileToolPanel tool={tool} active={active && sheet === null} prefill={prefills[tab.id]} onPrefillApplied={() => dropPrefill(tab.id)} />
                      ) : null}
                    </PanelActiveContext.Provider>
                  </div>
                );
              })
            )}
          </main>

          <MobileNav open={sheet} tabCount={tabs.length} trayCount={trayItems.length} onOpen={(id) => openSheet(id)} />
        </div>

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
        <TabsSheet
          open={sheet === 'tabs'}
          onClose={closeSheet}
          tabs={tabs}
          activeId={activeId}
          titleFor={titleFor}
          categoryFor={categoryFor}
          onActivate={(id) => dispatch({ type: 'activate', id })}
          onCloseTab={closeTab}
          onNew={() => openSheet('tools', true)}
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
