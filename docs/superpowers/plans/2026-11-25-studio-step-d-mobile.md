# Studio Step D — Mobile Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** On a phone, `/studio` is a real mobile app, not the desktop squeezed down: one tool full-screen, a thumb-reach bottom nav, bottom sheets for Tools / Tabs / Tray / Send to / Me, same tabs, Tray and Send to as desktop, same cartoon look.

**Architecture:** Lift the Studio state (tabs, persistence, Tray, prefills, actions) out of `StudioShell` into `useStudioWorkspace` so desktop and mobile share it. Build `MobileStudio` on the SAME `useToolSession` / `ToolInputPane` / `ResultPanel` (no mobile-only run logic). New reusable `BottomSheet`. Replace the old `MobileNativeShell` fallback and delete it.

**Tech Stack:** Next.js 15, React 19, Tailwind, node:test, Playwright (mobile emulation).

**Spec:** `docs/superpowers/specs/2026-11-24-studio-workspace-design.md` (Mobile layout) + this plan.

## Design (decisions)

```
┌──────────────────────────────┐ 56px header: tool title (tap = Tabs), ⌕ search, ♡ save
├──────────────────────────────┤
│ [ Inputs | Result • ]        │ segmented control (44px). Run → jumps to Result.
│  …scrolling content…         │ only this region scrolls
├──────────────────────────────┤
│ [↺]  [   ▶ Calculate      ]  │ action bar 56px.  Result view: [Copy] [Download] [Send ▸]
├──────────────────────────────┤
│ Tools   Tabs²   Tray²   Me   │ bottom nav 56px + safe-area. Labels always visible.
└──────────────────────────────┘
```
- The shell is one `h-[100dvh]` flex column; header, segmented control, action bar and nav are in normal flow, so **nothing is ever covered** and only the content area scrolls.
- **After a run** the view jumps to Result unless the engine reported a field-level error (then it stays on Inputs where the error is shown).
- **Send ▸** opens one sheet: "Keep in Tray" plus "Open in another tool" (filterable list of compatible tools). Big rows (≥ 48px).
- **Sheets** (all `BottomSheet`): Tools (search, Pinned, Recent, categories, Recipes), Tabs (card per open tool with close ×, "Open a tool"), Tray, Send, Me (account, appearance Light/Dark/System, install app, legal links). Close by ✕, Escape, backdrop tap or dragging the handle down; focus is trapped and restored; honours `prefers-reduced-motion` and safe areas.
- Targets ≥ 44×44px with gaps; inputs 16px (no iOS zoom; already in `globals.css`); no hover-only interactions.
- Mobile is decided once at mount (never swapped on resize/rotation, so a rotation cannot discard open tabs): width < 768px, or a coarse-pointer device shorter than 500px (phone in landscape).
- Theme: `banao_theme_v1` = light | dark | system, default **light**; applied before paint to avoid a flash. This restores the dark theme the old workstation used to host.
- Dev banner hidden below `md` (it covered the bottom nav).

## Global Constraints

- Reuse, don't fork: run/reset/copy/download/Send/Tray logic comes from the existing hooks and components.
- Cartoon tokens only (`toon`, `pop-*`, `font-display`, `bg-surface`, `bg-canvas`); calmer content areas; no emoji, no decorative motion, no hover-only controls.
- Every fixed bar reserves its own space; safe-area insets respected; no horizontal overflow at 320, 360, 390, 430 widths and 844×390 landscape.
- Accessibility: sheets are `role="dialog" aria-modal`, labelled, focus trapped and restored; nav has labels; `aria-selected`/`aria-current` state; visible focus.
- `pnpm typecheck`, `pnpm test`, and Playwright (desktop + mobile projects) stay green; verify on production builds.

## Review Focus

- Open tabs and inputs survive: rotation, switching sheets, backgrounding (reload restores tab list), Tray/Send round trips.
- A sheet never traps the user: Escape/backdrop/drag/✕ all close it; focus returns to its opener; background is inert.
- No control under 44px in nav/action bars/sheets; no horizontal scroll anywhere; result tables and long text scroll inside their own region.
- Keyboard-open behaviour: the focused field and the Run bar remain reachable (visualViewport).
- `requireAuth()` still gates every Run path on mobile; signed-out production shows the sign-in modal above the shell.
- Desktop behaviour is unchanged after the state lift.

---

### Task 1: Share state between desktop and mobile

**Files:** Create `apps/web/hooks/useStudioWorkspace.ts`, `apps/web/hooks/useToolLibrary.ts`, `apps/web/components/studio/StudioEmptyState.tsx`; Modify `StudioShell.tsx`, `Rail.tsx`; Test `scripts/test-phase15-studio-mobile.mjs` (add `test:phase15`, add to the chain); update phase 13/14 tests that read strings from `StudioShell`.

**Interfaces — Produces:**
```ts
useStudioWorkspace(initialToolSlug?: string | null): {
  state: WorkspaceState; dispatch: Dispatch<WorkspaceAction>;
  trayItems: TrayItem[]; dispatchTray: Dispatch<TrayAction>;
  prefills: Record<string, { token: number; values: Record<string, any> }>; dropPrefill(tabId: string): void;
  tools: ToolLike[]; actions: StudioActions;            // for <StudioActionsContext.Provider>
  openTool(tool: ToolItem): void; openRecipes(): void; closeTab(id: string): void;
  activeTab: StudioTab | undefined; activeSlug: string | null;
}
useToolLibrary(): { pinned: ToolItem[]; recent: ToolItem[] }    // storage + change events
StudioEmptyState({ onOpenTool, onOpenRecipes, trayCount, onOpenTray }): JSX.Element
```
Behavior of desktop is unchanged (the same persistence, `?tool=` single use, tray, prefill drop).

- [ ] **Step 1: Failing tests:** the two hooks and `StudioEmptyState` exist with those names; `StudioShell` and `Rail` import them and no longer contain `useReducer(workspaceReducer`/`readList(`; the hook file contains `restoreWorkspace`, `STUDIO_STORAGE_KEY`, `trayReducer`, `prefillFor`, `history.replaceState`.
- [ ] **Step 2:** FAIL → **Step 3:** extract (behavior-identical) → **Step 4:** typecheck, unit tests, production build + full desktop e2e green. **Step 5: Commit** `refactor(studio): shared workspace hook for desktop and mobile`

### Task 2: Mobile primitives

**Files:** Create `apps/web/components/ui/BottomSheet.tsx`, `apps/web/lib/ui/sheet.ts` (pure); Modify `ResultPanel.tsx` (`hideActions?: boolean`), `FavouriteButton.tsx` (`iconOnly?: boolean`), `DevAuthBanner.tsx` (`hidden md:block`), `globals.css` (sheet animation + reduced-motion).

**Interfaces — Produces:**
- `shouldDismissSheet(dragPx: number, velocityPxPerMs: number, sheetHeightPx: number): boolean` — true when dragged down ≥ 35% of the sheet, or ≥ 90px with velocity ≥ 0.5 px/ms; never for upward drags.
- `shouldUseMobileShell(env: { width: number; height: number; coarsePointer: boolean }): boolean` — `width < 768 || (coarsePointer && height < 500)`.
- `BottomSheet({ open, onClose, title, children, initialFocus?: 'first' | 'none', tall?: boolean })` — dialog semantics, focus trap + restore, Escape, backdrop tap, drag handle (pointer events, uses `shouldDismissSheet`), safe-area bottom padding, scrollable body, visualViewport-aware max height.

- [ ] **Step 1: Failing tests (real behavior):** `shouldDismissSheet` — small slow drag no; ≥ 35% yes; short fast flick yes; upward never; `shouldUseMobileShell` — 390×844 yes, 1024×768 no, 844×390 coarse yes, 844×390 mouse no, 767 yes, 768 no. Source: `BottomSheet` has `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape`, focus restore, `prefers-reduced-motion` handling in CSS; `ResultPanel` has `hideActions`; `FavouriteButton` has `iconOnly`; banner has `hidden md:block`.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** typecheck + tests. **Step 5: Commit** `feat(ui): bottom sheet and mobile helpers`

### Task 3: The mobile Studio

**Files:** Create `apps/web/components/studio/mobile/{MobileStudio,MobileToolPanel,MobileNav,ToolsSheet,TabsSheet,TraySheet,SendSheet,MeSheet}.tsx`, `apps/web/lib/studio/mobileView.ts` (pure); Modify `StudioApp.tsx`, `TrayDrawer.tsx` (extract `TrayList` shared with `TraySheet`).

**Interfaces — Produces:** `nextViewAfterRun(outcome: { hadOutput: boolean; hadError: boolean; hasFieldErrors: boolean }): 'input' | 'result'` (success → result; field error → input; other error → result; nothing → input). `MobileStudio({ initialToolSlug, initialCategory })` wired exactly as in Design. `StudioApp` picks `MobileStudio` when `shouldUseMobileShell` at mount, else `StudioShell`; never swaps afterwards.

- [ ] **Step 1: Failing tests:** `nextViewAfterRun` cases; source: `MobileStudio` uses `useStudioWorkspace`, `StudioActionsContext.Provider`, all five sheets, `MobileNav`; `MobileToolPanel` uses `useToolSession`, `ToolInputPane`, `ResultPanel` with `hideActions`, never imports `runToolEngine`/`executeTool`; `MobileNav` has four labelled buttons with `min-h-[56px]`; `StudioApp` imports `shouldUseMobileShell` and no longer imports `MobileNativeShell`.
- [ ] **Step 2:** FAIL → **Step 3:** implement (load `antislop:antislop-ui` first; design as above) → **Step 4:** typecheck + tests; real-browser phone-emulation check with screenshots at 390×844. **Step 5: Commit** `feat(studio): mobile Studio shell`

### Task 4: Theme

**Files:** Create `apps/web/lib/theme.ts` (pure), `apps/web/hooks/useTheme.ts`; Modify `apps/web/app/layout.tsx` (inline pre-paint script), `MeSheet.tsx`, `Navbar.tsx` (desktop toggle).

**Interfaces:** `parseTheme(raw: unknown): 'light' | 'dark' | 'system'` (anything else → `'light'`); `resolveTheme(pref, systemPrefersDark): 'light' | 'dark'`.

- [ ] **Step 1: Failing tests:** `parseTheme`/`resolveTheme` real behavior; layout contains the pre-paint script reading `banao_theme_v1`; `useTheme` writes the key and toggles `dark` on `<html>`; Me sheet has Light/Dark/System.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** typecheck/tests; screenshots of dark mode on mobile Studio and desktop Studio; fix any unreadable contrast found (active tab, sheets, result cards). **Step 5: Commit** `feat(theme): light/dark/system with pre-paint apply`

### Task 5: Mobile e2e and polish

**Files:** Create `tests/studio-mobile.spec.ts`; Modify `playwright.config.ts` (a `mobile` project: iPhone 13 emulation); small tool-page mobile polish in `ToolRunner.tsx` (compact banner so inputs sit above the fold).

- [ ] **Step 1: e2e (real phone emulation):** open a tool from the Tools sheet; Run jumps to Result; Edit via the segmented control; Copy; Send ▸ → Keep in Tray → Tray sheet shows it; Send ▸ → open in another tool → new tab prefilled (text and the QR→Image Compressor file chain); Tabs sheet switch/close; reload restores tabs; sheet closes by Escape, backdrop and ✕, focus returns to the opener; field-level error stays on Inputs; nav and action-bar controls ≥ 44px; no horizontal overflow at 320/360/390/430 and 844×390; segmented/aria states; Me sheet theme toggle persists and applies `dark`.
- [ ] **Step 2:** production build; run all projects ×3 → green; look at every screen (light and dark) in screenshots and fix real issues found. **Step 3: Commit** `test(studio): mobile e2e; tool page mobile polish`

### Task 6: Cleanup, review, verification

- [ ] **Step 1:** delete `MobileNativeShell.tsx`, `MobileAppShell.tsx`, `hooks/useToolLifecycle.ts`, `components/surfaces/mobile/` if empty; fix tests that referenced them (phase 11 handler list etc.).
- [ ] **Step 2:** independent Opus review focused on the Review Focus list; fix Critical/Important in one pass.
- [ ] **Step 3:** final: typecheck, unit suite, production build, full e2e ×4 (desktop + mobile), mutation check on one mobile behavior. **Step 4: Commit** `chore(studio): remove the old mobile shells`
