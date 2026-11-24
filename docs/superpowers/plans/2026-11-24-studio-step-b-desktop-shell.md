# Studio Step B — desktop Studio shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `/studio` becomes the pro workspace on desktop: left rail, tab strip (up to 8 tools + a Recipes tab), ⌘K opens tools in tabs, tabs persist across reloads. `/dashboard` redirects to it.

**Architecture:** Pure reducer (`lib/studio/workspace.ts`) owns tab state and persistence format. `StudioShell` wires reducer + localStorage + rail + tab strip + panels. Each open tool is a mounted `StudioToolPanel` using `useToolSession(tool, { shortcut: active })` so state survives tab switches and only the active tab reacts to Ctrl+Enter. Mobile (<768px) keeps `MobileNativeShell` until step D.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind (existing cartoon tokens `toon`, `pop-*`), node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-24-studio-workspace-design.md`; builds on step A (`useToolSession`, `ResultPanel`).

## Global Constraints

- Cartoon look: reuse existing tokens/classes (`toon`, `toon-sm`, `toon-press`, `pop-*`, `font-display`, `bg-surface`, `bg-canvas`, `border-pop-ink`); content panes calmer than chrome.
- Every Run still goes through `requireAuth()` (inside the hook).
- Max 8 tabs; opening a 9th evicts the oldest NON-active tab. One tab per tool (`tool:<slug>`); the Recipes tab id is `recipes`.
- Persist only tab list + active id in `localStorage['banao_studio_v1']`; validate on read; never persist files/results.
- Accessibility: `role="tablist"`/`tab`/`tabpanel`, `aria-selected`, arrow-key navigation, visible focus, ≥ 40px click targets, labelled icon buttons.
- Keyboard: ⌘/Ctrl+K palette (existing), Alt+1…8 jump to tab, Alt+W close active tab.
- `pnpm typecheck`, `pnpm test`, and Playwright e2e stay green; `/tool/[slug]` unchanged.
- No fake numbers or status text in the shell.

## Review Focus

- Switching tabs must NOT lose a tab's inputs or result (panels stay mounted, hidden with `hidden`).
- Ctrl/Cmd+Enter with several tabs open runs ONLY the active tool, once.
- Reload with corrupted / stale `banao_studio_v1` (unknown slug, bad JSON, > 8 tabs, duplicate ids) never crashes; falls back to empty/valid state.
- `/dashboard?tool=x` and `?category=y` land on `/studio` with the right tab/category opened.
- Closing the active tab picks a sensible neighbor; closing the last shows the empty state, not a blank screen.
- Opening the same tool twice activates the existing tab (no duplicate).
- Narrow viewport still works (MobileNativeShell fallback), including resize across 768px without losing the app.

---

### Task 1: Pure workspace reducer and persistence

**Files:** Create `apps/web/lib/studio/workspace.ts` (no imports); Test `scripts/test-phase13-studio-workspace.mjs` (add to `pnpm test` + `test:phase13`).

**Interfaces — Produces:**
```ts
export const MAX_TABS = 8;
export const STUDIO_STORAGE_KEY = 'banao_studio_v1';
export type TabKind = 'tool' | 'recipes';
export interface StudioTab { id: string; kind: TabKind; slug?: string }
export interface WorkspaceState { tabs: StudioTab[]; activeId: string | null }
export type WorkspaceAction =
  | { type: 'open'; tab: StudioTab } | { type: 'close'; id: string }
  | { type: 'activate'; id: string } | { type: 'cycle'; dir: 1 | -1 } | { type: 'jump'; index: number };
export const EMPTY_WORKSPACE: WorkspaceState;
export function toolTab(slug: string): StudioTab;      // { id: `tool:${slug}`, kind:'tool', slug }
export const RECIPES_TAB: StudioTab;                    // { id:'recipes', kind:'recipes' }
export function workspaceReducer(s: WorkspaceState, a: WorkspaceAction): WorkspaceState;
export function serializeWorkspace(s: WorkspaceState): string;
export function restoreWorkspace(raw: string | null, isKnownSlug: (slug: string) => boolean): WorkspaceState;
```
Semantics: `open` existing id → activate only; new → append + activate; at `MAX_TABS` first evict the first tab whose id !== activeId. `close` active → activate right neighbor else left else null; unknown id → unchanged. `activate`/`jump` unknown → unchanged. `cycle` wraps; no tabs → unchanged. `restoreWorkspace`: null/bad JSON/non-object → EMPTY; drops malformed tabs, unknown slugs, duplicate ids; caps at MAX_TABS (keep first 8); `activeId` valid else last tab else null.

- [ ] **Step 1: Failing tests** (real behavior): open adds+activates; open duplicate activates without duplicating; 9th open evicts oldest non-active (and never the active one, incl. when the oldest IS active); close active picks right then left then null; close non-active keeps active; cycle wraps both directions; jump by index in/out of range; serialize→restore round-trip; restore with `'{bad'`, `null`, `'[]'`, unknown slug, duplicate ids, 12 tabs, activeId pointing at nothing → valid state each time (assert exact expected states).
- [ ] **Step 2:** `node --test scripts/test-phase13-studio-workspace.mjs` → FAIL.
- [ ] **Step 3:** Implement the module exactly as specified.
- [ ] **Step 4:** run → PASS; wire `test:phase13` into root `package.json` and the `test` chain.
- [ ] **Step 5: Commit** `feat(studio): pure workspace reducer + persistence`

### Task 2: Extract `ToolInputPane` from ToolRunner

**Files:** Create `apps/web/components/tool/ToolInputPane.tsx`; Modify `apps/web/components/ToolRunner.tsx`; Test `scripts/test-phase13-studio-workspace.mjs` (source assertions).

**Interfaces — Produces:** `ToolInputPane(props: { tool: ToolItem; session: ReturnType<typeof useToolSession>; actionLabel?: string })` — the form (`AutoGeneratedToolForm`/`InteractiveToolInputs` selection, field-error clearing, example presets keeping uploads) plus the Run/Reset buttons and the privacy/shortcut line, moved verbatim from ToolRunner's "Main Interactive Tool Card" (minus the outer card wrapper and the result panel). Also export `getActionButtonLabel(tool, executing)` from this file and use it in ToolRunner's mobile sticky bar.

- [ ] **Step 1: Failing tests:** `ToolInputPane.tsx` exports `ToolInputPane` and `getActionButtonLabel`, contains `AutoGeneratedToolForm`; `ToolRunner.tsx` imports `ToolInputPane` and no longer contains `<AutoGeneratedToolForm`/`<InteractiveToolInputs`.
- [ ] **Step 2:** run → FAIL. **Step 3:** extract (behavior-identical). **Step 4:** `pnpm typecheck`, `pnpm test`; production build + the step-A verification script + Playwright e2e → all pass; before/after screenshot of `/tool/percentage-calculator` identical.
- [ ] **Step 5: Commit** `refactor(tool): ToolInputPane extracted for reuse in Studio`

### Task 3: Shell skeleton — tabs, panels, empty state, page

**Files:** Create `apps/web/components/studio/{StudioShell,TabStrip,StudioToolPanel,RecipesPanel,StudioApp}.tsx`; Modify `apps/web/app/studio/page.tsx`, `apps/web/components/Navbar.tsx` (accept `onSelectTool?: (tool: ToolItem) => void`, pass to `CommandPalette`); Test: `scripts/test-phase13-studio-workspace.mjs` (source assertions).

**Interfaces:**
- `StudioApp()` (client, in `<Suspense>`): `window.innerWidth < 768` → `<MobileNativeShell initialTool initialCategory />` (as the old dashboard page did, with the same `?tool`/`?category` resolution), else `<StudioShell initialToolSlug initialCategory />`; renders nothing until width is known (no SSR mismatch).
- `StudioShell({ initialToolSlug?, initialCategory? })`: `useReducer(workspaceReducer, EMPTY_WORKSPACE)`; after mount `restoreWorkspace(localStorage, slug => !!getToolBySlug(slug))`, then open `initialToolSlug` if given; persists with `serializeWorkspace` after hydration; renders `<Navbar onSelectTool={t => dispatch(open toolTab(t.slug))} />`, `<Rail>` (Task 4; placeholder `<aside>` until then), `<TabStrip>`, one panel per open tab (all mounted, inactive ones `hidden`), empty state with search/recents/starter tools/Open Recipes. Alt+1…8 and Alt+W handlers. Height fills the viewport below the navbar.
- `TabStrip({ tabs, activeId, titleFor, onActivate, onClose, onOpenRecipes })`: `role="tablist"`, each tab `role="tab"` + `aria-selected` + close button `aria-label="Close <title>"`; ArrowLeft/Right/Home/End move focus+activation; overflow scrolls horizontally; "+" button focuses the ⌘K palette (dispatch the same keyboard event the Navbar listens for).
- `StudioToolPanel({ tool, active })`: `useToolSession(tool, { shortcut: active })`; header (title, category chip, privacy chip, `FavouriteButton`); two-pane grid `ToolInputPane` | (`ResultPanel` or a calm "Run the tool to see the result here" placeholder).
- `RecipesPanel()`: the current `/studio` hero text + `<PlaybookStudio />` + the three explainer cards, moved out of `page.tsx`.
- `app/studio/page.tsx` keeps its `metadata`, renders `<StudioApp />` only (no Footer).

- [ ] **Step 1: Failing tests:** each file exists/exports; `StudioShell` uses `workspaceReducer`, `restoreWorkspace`, `serializeWorkspace`, `hidden` on inactive panels, `Alt` shortcuts; `StudioToolPanel` calls `useToolSession(tool, { shortcut: active })`; `TabStrip` has `role="tablist"`, `role="tab"`, `aria-selected`; `Navbar` accepts `onSelectTool` and passes it on; `page.tsx` no longer imports `PlaybookStudio` directly.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement (load the `antislop:antislop-ui` skill first for visual quality). **Step 4:** `pnpm typecheck && pnpm test` PASS; open `/studio` in a real browser and exercise it (screenshots desktop 1440×900 + 1024×768).
- [ ] **Step 5: Commit** `feat(studio): tabbed Studio shell`

### Task 4: Rail — Pinned, Recent, categories, search

**Files:** Create `apps/web/components/studio/Rail.tsx`; Modify `apps/web/app/tool/[slug]/FavouriteButton.tsx` (dispatch `window` event `banao-favourites-changed` after saving), `StudioShell.tsx` (use Rail); Test source assertions.

**Interfaces:** `Rail({ activeSlug, onOpenTool(tool), onOpenRecipes(), collapsed, onToggleCollapsed })` — search input (filters with `searchToolsSmart`, results replace the lists), **Pinned** (from `banao_favourites_v1`, refreshed on `banao-favourites-changed`), **Recent** (from `banao_recents_v1`, refreshed when `activeSlug` changes), 8 category accordions from `ACTIVE_USER_CATEGORIES` + `getToolsByUserCategory` (the active tool's category open by default), a "Recipes" entry. Items show `getToolGlyph` icon + title, active item highlighted, `aria-current`. Collapsed mode = icon-only column with tooltips (`title`).

- [ ] **Step 1: Failing tests:** `Rail.tsx` exports `Rail`, reads both storage keys, listens for `banao-favourites-changed`, uses `searchToolsSmart` and `ACTIVE_USER_CATEGORIES`; `FavouriteButton.tsx` dispatches that event.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** typecheck/test PASS; real-browser check (search "pdf", open an item, pin from tab header → appears in Pinned). **Step 5: Commit** `feat(studio): rail with pinned, recent, categories, search`

### Task 5: Cutover — nav, redirect, links, cleanup

**Files:** Modify `apps/web/components/Navbar.tsx` (remove the "Workspace" link; avatar menu link `/dashboard`→`/studio`), `apps/web/next.config.js` (permanent redirect `/dashboard` → `/studio`), `apps/web/app/sitemap.ts` (drop `/dashboard`, ensure `/studio`), `apps/web/app/page.tsx` (~line 1011), `apps/web/components/InteractiveTourHero.tsx` (~82, ~312), `apps/web/public/manifest.json` shortcut if it points at `/dashboard`, `scripts/test-phase8-ci-gates.mjs` (allow `/studio`); Delete `apps/web/app/dashboard/page.tsx`, `apps/web/components/surfaces/desktop/DesktopWorkstation.tsx` (only if no remaining references).

- [ ] **Step 1: Failing tests:** no `href="/dashboard"` anywhere in `apps/web` source; Navbar has no "Workspace"; `next.config.js` redirects `/dashboard` → `/studio`; sitemap lists `/studio` and not `/dashboard`; `DesktopWorkstation.tsx` and `app/dashboard/page.tsx` do not exist.
- [ ] **Step 2:** FAIL → **Step 3:** implement. **Step 4:** `pnpm typecheck && pnpm test`; confirm the redirect keeps the query string (`/dashboard?tool=pdf-merger` → `/studio?tool=pdf-merger`) on a production build. **Step 5: Commit** `feat(studio): route cutover, Workspace link replaced by Studio`

### Task 6: E2E suite, production verification, review

**Files:** Create `tests/studio.spec.ts`.

- [ ] **Step 1: Write e2e (real browser, desktop 1440×900)** — (a) `/dashboard?tool=percentage-calculator` lands on `/studio?tool=percentage-calculator` with that tab selected; (b) open two tools from the rail, run tool 1, switch to tool 2 and back → result still visible; (c) ⌘/Ctrl+K and picking a tool opens a new tab and the URL stays `/studio`; (d) reload restores open tabs and the active tab; (e) closing the active tab activates its neighbor, closing all shows the empty state; (f) Ctrl+Enter with two tabs runs only the active tool (usage counter in `banao_usage_v1` increments for it only); (g) Recipes tab shows the playbooks; (h) opening 9 tools keeps 8 tabs and never evicts the active one; (i) corrupted `banao_studio_v1` (bad JSON + unknown slug) loads cleanly; (j) Alt+W closes the active tab.
- [ ] **Step 2:** Run against `NEXT_PUBLIC_E2E_AUTH_BYPASS=1 pnpm build` + `next start` → all PASS (existing 13 + new).
- [ ] **Step 3:** Fix anything real the e2e finds (root cause, test-first where logic).
- [ ] **Step 4:** Whole-step independent review (Opus), fix Critical/Important in one pass, final full verification.
- [ ] **Step 5: Commit** `test(studio): e2e for the Studio workspace`
