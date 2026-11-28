'use client';

import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ACTIVE_USER_CATEGORIES } from '@banao/tool-registry';
import type { ToolItem } from '@banao/shared-types';
import { RECIPES_TAB, type StudioTab } from '@/lib/studio/workspace';
import { openableTool } from '@/lib/studio/registry';
import { expiringSoon } from '@/lib/studio/tray';
import { PHONE_START, canGoBack, phoneNavReducer, sameNav, type PhoneNav, type RecentPreview } from '@/lib/studio/phoneNav';
import { useStudioWorkspace } from '@/hooks/useStudioWorkspace';
import { FavouriteButton } from '@/app/tool/[slug]/FavouriteButton';
import { StudioActionsContext, type StudioActions } from '@/components/studio/StudioActions';
import { PanelActiveContext } from '@/components/studio/PanelActive';
import { RecipesPanel } from '@/components/studio/RecipesPanel';
import { PhoneRuntimeContext, type PhoneRuntime } from './PhoneRuntime';
import { AppBar } from './AppBar';
import { ControlPanel } from './ControlPanel';
import { FolderSheet } from './FolderSheet';
import { HomeScreen } from './HomeScreen';
import { MobileToolPanel } from './MobileToolPanel';
import { NavBar } from './NavBar';
import { RecentsScreen } from './RecentsScreen';
import { SettingsScreen } from './SettingsScreen';
import { ToolsSheet } from './ToolsSheet';
import { TrayScreen } from './TrayScreen';

interface MobileStudioProps {
  initialToolSlug?: string | null;
  initialCategory?: string | null;
}

/**
 * The Studio on a phone, built like a phone: a Home screen of app icons, apps that open full screen and stay open
 * in Recents, Back / Home / Recents buttons, and a Control panel you pull down. Every open app stays mounted, so
 * switching away never loses what you typed or the result you had.
 */
export function MobileStudio({ initialToolSlug, initialCategory }: MobileStudioProps) {
  const {
    state, dispatch, trayItems, dispatchTray, trayNow, trayNotice, dismissTrayNotice, prefills, dropPrefill, tools, actions,
    openTool, openRecipes, closeTab, activeTab, activeSlug
  } = useStudioWorkspace(initialToolSlug);
  const { tabs, activeId } = state;

  // A deep link to a tool opens that app; anything else starts at Home.
  // A deep link to a tool opens that app; anything else starts at Home (a reload starts at Home too).
  const [nav, dispatchNav] = useReducer(phoneNavReducer, initialToolSlug, (slug) =>
    slug && openableTool(slug) ? { screen: 'app' as const, from: 'home' as const } : PHONE_START
  );

  // Keep the browser history in step with the Studio's screens, so Back (the button or the device's) returns to the
  // screen before. Moving between Tray and Settings replaces the step rather than adding one: Back from Settings goes to
  // where you started, not to Tray. A reload starts over at Home, so this page's first step is always written fresh.
  const firstStep = useRef(true);
  useEffect(() => {
    const h = window.history;
    if (firstStep.current) {
      firstStep.current = false;
      if (nav.screen !== 'home') {
        h.replaceState({ ...h.state, phoneNav: PHONE_START }, '');
        h.pushState({ ...h.state, phoneNav: nav }, '');
      } else {
        h.replaceState({ ...h.state, phoneNav: nav }, '');
      }
      return;
    }
    const here = (h.state as { phoneNav?: PhoneNav } | null)?.phoneNav;
    if (sameNav(here, nav)) return;
    const overlay = (s: PhoneNav) => s.screen === 'tray' || s.screen === 'settings';
    if (here && overlay(here) && overlay(nav)) h.replaceState({ ...h.state, phoneNav: nav }, '');
    else h.pushState({ ...h.state, phoneNav: nav }, '');
  }, [nav]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const saved = (e.state as { phoneNav?: PhoneNav } | null)?.phoneNav;
      if (saved) dispatchNav({ type: 'restore', nav: saved });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [controlOpen, setControlOpen] = useState(false);
  const [folder, setFolder] = useState<{ id: string; name: string } | null>(null);
  // A ?category= link with nothing open lands in search with that category expanded.
  const [searchOpen, setSearchOpen] = useState(() => Boolean(initialCategory && !initialToolSlug && state.tabs.length === 0));
  const overlayOpen = controlOpen || folder !== null || searchOpen;

  // What running apps tell the phone: a line for their Recents card, and who handles Back first.
  const [statuses, setStatuses] = useState<Record<string, RecentPreview | null>>({});
  const backHandlers = useRef<Record<string, () => boolean>>({});
  const runtime: PhoneRuntime = useMemo(
    () => ({
      setStatus: (tabId, preview) =>
        setStatuses((prev) => (JSON.stringify(prev[tabId] ?? null) === JSON.stringify(preview) ? prev : { ...prev, [tabId]: preview })),
      registerBack: (tabId, handler) => {
        if (handler) backHandlers.current[tabId] = handler;
        else delete backHandlers.current[tabId];
      }
    }),
    []
  );

  useEffect(() => {
    if (tabs.length === 0) dispatchNav({ type: 'tabsEmptied' });
  }, [tabs.length]);

  const openApp = useCallback(
    (tool: ToolItem) => {
      openTool(tool);
      dispatchNav({ type: 'app' });
    },
    [openTool]
  );
  const openRecipesApp = useCallback(() => {
    openRecipes();
    dispatchNav({ type: 'app' });
  }, [openRecipes]);
  const closeAll = useCallback(() => {
    tabs.forEach((tab) => dispatch({ type: 'close', id: tab.id }));
  }, [tabs, dispatch]);

  // Sending a result into another tool opens that tool, wherever the Tray was used from.
  const phoneActions: StudioActions = useMemo(
    () => ({
      ...actions,
      sendTo: (item, slug) => {
        actions.sendTo(item, slug);
        dispatchNav({ type: 'app' });
      }
    }),
    [actions]
  );

  const goBack = () => {
    // an app gets the first go: a tool showing its Result goes back to its Inputs before the phone goes Home
    if (nav.screen === 'app' && activeId && backHandlers.current[activeId]?.()) return;
    if (!canGoBack(nav)) return;
    // Back is the browser's back: the screen it returns to is the one saved in the step before (see above)
    window.history.back();
  };

  const titleFor = (tab: StudioTab) => (tab.kind === 'recipes' ? 'Recipes' : openableTool(tab.slug || '')?.title ?? tab.slug ?? 'Tool');
  const categoryFor = (tab: StudioTab) => (tab.kind === 'recipes' ? 'Chain tools into one pack' : openableTool(tab.slug || '')?.category ?? '');
  const toolFor = (tab: StudioTab) => (tab.kind === 'tool' ? openableTool(tab.slug || '') : null);
  const activeTool = activeTab?.kind === 'tool' ? openableTool(activeTab.slug || '') : null;
  const runningSlugs = useMemo(() => new Set(tabs.map((t) => t.slug).filter((s): s is string => Boolean(s))), [tabs]);
  const trayExpiring = expiringSoon(trayItems, trayNow).length;
  const showControl = () => setControlOpen(true);

  return (
    <PhoneRuntimeContext.Provider value={runtime}>
      <StudioActionsContext.Provider value={phoneActions}>
        <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-text-primary">
          {/* While a popup is open the phone behind it is inert: not focusable, not tappable, not read out. */}
          <div inert={overlayOpen} className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1 overflow-hidden">
              {/* Home stays mounted so its scroll position is kept */}
              <div hidden={nav.screen !== 'home'} className="screen-in h-full">
                <HomeScreen
                  runningSlugs={runningSlugs}
                  onOpenTool={openApp}
                  onOpenFolder={setFolder}
                  onSearch={() => setSearchOpen(true)}
                  onOpenTray={() => dispatchNav({ type: 'tray' })}
                  onOpenRecipes={openRecipesApp}
                  onOpenSettings={() => dispatchNav({ type: 'settings' })}
                  onOpenControl={showControl}
                  trayCount={trayItems.length}
                  trayAttention={trayExpiring > 0}
                  recipesRunning={tabs.some((t) => t.kind === 'recipes')}
                />
              </div>

              {/* Every open app stays mounted, shown only while it is the app on screen */}
              <div hidden={nav.screen !== 'app'} className="app-in h-full">
                <div className="flex h-full flex-col">
                  {activeTab && (
                    <AppBar
                      kicker={categoryFor(activeTab)}
                      title={titleFor(activeTab)}
                      onOpenControl={showControl}
                      right={activeTool ? <FavouriteButton toolId={activeTool.id} toolTitle={activeTool.title} iconOnly /> : undefined}
                    />
                  )}
                  <main className="min-h-0 flex-1">
                    {tabs.map((tab) => {
                      const isActive = tab.id === activeId;
                      const tool = toolFor(tab);
                      return (
                        <div key={tab.id} role="region" aria-label={titleFor(tab)} hidden={!isActive} className="h-full">
                          <PanelActiveContext.Provider value={isActive}>
                            {tab.kind === 'recipes' ? (
                              <RecipesPanel />
                            ) : tool ? (
                              <MobileToolPanel
                                tool={tool}
                                tabId={tab.id}
                                active={isActive && nav.screen === 'app' && !overlayOpen}
                                prefill={prefills[tab.id]}
                                onPrefillApplied={() => dropPrefill(tab.id)}
                              />
                            ) : null}
                          </PanelActiveContext.Provider>
                        </div>
                      );
                    })}
                  </main>
                </div>
              </div>

              {nav.screen === 'recents' && (
                <div className="view-in h-full">
                  <RecentsScreen
                    tabs={tabs}
                    activeId={activeId}
                    titleFor={titleFor}
                    categoryFor={categoryFor}
                    toolFor={toolFor}
                    statuses={statuses}
                    onOpen={(id) => {
                      dispatch({ type: 'activate', id });
                      dispatchNav({ type: 'app' });
                    }}
                    onClose={closeTab}
                    onCloseAll={closeAll}
                    onHome={() => dispatchNav({ type: 'home' })}
                  />
                </div>
              )}
              {nav.screen === 'tray' && (
                <div className="app-in h-full">
                  <TrayScreen
                    items={trayItems}
                    tools={tools}
                    info={{ now: trayNow, notice: trayNotice, onDismissNotice: dismissTrayNotice }}
                    onRemove={(id) => dispatchTray({ type: 'remove', id })}
                    onClear={() => dispatchTray({ type: 'clear' })}
                    onSendTo={phoneActions.sendTo}
                    onOpenControl={showControl}
                  />
                </div>
              )}
              {nav.screen === 'settings' && (
                <div className="app-in h-full">
                  <SettingsScreen onOpenControl={showControl} />
                </div>
              )}
            </div>

            <NavBar
              canGoBack={canGoBack(nav)}
              onBack={goBack}
              onHome={() => dispatchNav({ type: 'home' })}
              onRecents={() => dispatchNav({ type: 'recents' })}
              atHome={nav.screen === 'home'}
              recentsOpen={nav.screen === 'recents'}
              openCount={tabs.length}
            />
          </div>

          <ControlPanel
            open={controlOpen}
            onClose={() => setControlOpen(false)}
            openCount={tabs.length}
            trayCount={trayItems.length}
            trayExpiring={trayExpiring}
            onOpenTray={() => dispatchNav({ type: 'tray' })}
            onOpenRecipes={openRecipesApp}
            onSearch={() => setSearchOpen(true)}
            onOpenSettings={() => dispatchNav({ type: 'settings' })}
            onCloseAll={closeAll}
          />
          <FolderSheet open={folder !== null} onClose={() => setFolder(null)} category={folder} runningSlugs={runningSlugs} onOpenTool={openApp} />
          <ToolsSheet
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            focusSearch={!initialCategory || Boolean(initialToolSlug) || tabs.length > 0}
            initialCategory={initialCategory}
            activeSlug={activeSlug}
            recipesActive={activeId === RECIPES_TAB.id}
            onOpenTool={openApp}
            onOpenRecipes={openRecipesApp}
          />
        </div>
      </StudioActionsContext.Provider>
    </PhoneRuntimeContext.Provider>
  );
}
