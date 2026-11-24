# Buzz Studio — one workspace for single tools and pro sessions

Status: DRAFT for approval (2026-11-24). Depends on branch `feat/signin-gate` (requireAuth gate).

## Intent and why
Banao Buzz is 164 free in-browser tools. Today it feels like separate tools: four entry points (home, `/tool/[slug]`, `/dashboard`, `/studio`) with two visual languages, a flat 164-item sidebar, and no way to carry a result from one tool into the next. Two kinds of people use it:
- **Single-tool users** arrive from search, do one job, leave. Keep that fast and shareable.
- **Pro users** (my proposal for the target: freelancers, small-business owners, accountants, students, developers doing hop-after-hop work: quote → invoice → merge PDFs → compress → resize image) want to stay in one place with several tools open and move results between them without download/re-upload.

Both must be served by **one system**, not two.

## Goals
1. One app shell, one visual language (the existing cartoon tokens: `toon`, `pop-*`, Baloo/Nunito), on desktop and mobile.
2. **Studio** at `/studio`: tabbed workspace (up to 8 open tools), left rail (Pinned, Recent, 8 categories), ⌘K palette, right-hand **Tray**, and **Recipes** (today's Studio playbooks) as a launcher.
3. **Tray**: any result (text or file) can be sent to the Tray, and "Send to…" opens a compatible tool in a new tab with that input prefilled. Compatibility comes from the tool's own `FieldSpec` (`type` textarea/text, `accept` for file fields) and the `ResultView` (`textResult`/`copyText`, `download.mimeType`).
4. Single tool pages `/tool/[slug]` stay (SEO, deep links) and use the same components; each gets "Open in Studio".
5. Remove duplication: ONE `useToolSession(tool)` hook and ONE `<ToolPanel>` used by the tool page, a Studio tab, and the mobile shell.
6. Persist only what is safe: open tabs + their text inputs (`banao_studio_v1`, localStorage). Files and Tray contents stay in memory only ("nothing leaves your device" stays true and large blobs are never stored).

## Non-goals (v1)
Drag-reorder of tabs, split view, named/saved workspaces, cloud sync, collaboration, any change to tool engines, the fake-tool audit (separate job), Group Room (removed).

## Anti-goals (failure even if it works)
A second design language; run logic duplicated again; fake status numbers (the current "LATENCY 0ms / RAM ~3.8MB" strip is not measured — drop it or measure it); regressions to `/tool/[slug]` SEO/offline; a gate bypass (every Run still calls `requireAuth()`); anything that hides the sign-in modal behind chrome.

## Constraints
Next.js 15 App Router, React 19, Tailwind; client-side engines unchanged; offline PWA keeps working; touch targets ≥ 44px; respects safe areas; keyboard-complete and accessible (tablist roles, arrow-key tab navigation, focus management in sheets/modals); `pnpm typecheck`, `pnpm test`, Playwright e2e stay green after every phase. New pure logic (tray compatibility, workspace reducer) lives in dependency-free `.ts` files under `apps/web/lib/studio/` so `node:test` can import them directly (Node ≥ 22.6 type stripping; builder confirms CI's Node version).

## Approaches considered
1. **Add tabs to the existing DesktopWorkstation/MobileNativeShell.** Least churn, but keeps three copies of run logic and two design languages; every new feature built three times. Rejected.
2. **New Studio shell on a shared `useToolSession` + `<ToolPanel>`, migrate the tool page and delete the old surfaces.** Medium churn; removes ~1,900 duplicated lines; one place to fix bugs. **Chosen (my call).**
3. **One tab = an iframe/route of `/tool/[slug]`.** Easy, but no shared Tray state, heavy memory, poor mobile, awkward offline. Rejected.

## Design

### Naming and routes (my call — flag if you disagree)
The nav has both "Studio" and "Workspace" today, which is confusing. One name: **Studio**.
- `/studio` = the workspace (tabs + rail + tray). Playbooks become **Recipes** inside it.
- `/dashboard` and `?tool=` links permanently redirect to `/studio?tool=…`.
- `/tool/[slug]` unchanged URL; same `<ToolPanel>`.

### Desktop layout
```
┌ logo   [ ⌘K  Search 164 tools… ]                    Recipes  Tray(2)  ☾  (U) ┐
├────────┬───────────────────────────────────────────────────────────────────┤
│ ★ Pinned│ [PDF Merger ×][Image Compressor ×][Invoice ×][ + ]               │
│  PDF Mrg├───────────────────────────────────────────┬───────────────────────┤
│ ⏱ Recent│  INPUT                  │  RESULT          │  TRAY                 │
│  …      │  fields / drop zone     │  headline, table │  merged.pdf   Send to ▸│
│ ▸ PDF   │                         │  preview         │  summary.txt  Send to ▸│
│ ▸ Image │                         │                  │                       │
│ ▸ Calc… │  [Run ⌘↵] [Reset]       │ [Copy][Download][→ Tray]                │
└────────┴─────────────────────────────┴──────────────────┴───────────────────────┘
 status: Online · Signed in as … (only facts the app can verify)
```
Tabs are sticker-style (2px ink border, active tab raised with hard shadow); chrome uses the cartoon language, tool content stays calm and readable (less shadow noise inside panels). Rail collapses to icons. Tray is a toggleable right drawer.

### Mobile layout
Single tool full-screen with an **Input | Result** segmented control; sticky **Run** bar above a bottom nav: **Tools · Tabs · Tray · Search · Me**.
- Tools = bottom sheet with categories/pinned/recent.
- Tabs = card switcher sheet (like a mobile browser), swipe to close.
- Tray = bottom sheet with "Send to".
- The same `<ToolPanel>`; no separate mobile run logic.

### Architecture
- `apps/web/hooks/useToolSession.ts` — inputs, output, errors, executing, timing, copy, download, file-drop; calls `requireAuth()` then `executeTool`/`runToolEngine` + `recordToolUsage`. Replaces the three copies and the unused `useToolLifecycle`.
- `apps/web/components/tool/ToolPanel.tsx` — header, form (reuses `InteractiveToolInputs`/`AutoGeneratedToolForm`), result (reuses `ResultViewRenderer`), action bar incl. "→ Tray".
- `apps/web/lib/studio/workspace.ts` — pure reducer: tabs (max 8), active tab, pin/recent, persistence shape. `apps/web/lib/studio/tray.ts` — pure: `toTrayItem(result)`, `compatibleTools(item, tools)`, `prefill(item, tool)`.
- `apps/web/context/StudioContext.tsx` — provider wiring the reducer to localStorage and the in-memory Tray.
- `apps/web/components/studio/` — `StudioShell`, `TabStrip`, `Rail`, `TrayDrawer`, `RecipesPanel` (hosts the existing `PlaybookStudio`), mobile sheets.
- Extend `CommandPalette` (⌘K): recents first, opens tools in a tab, shows shortcuts. Shortcuts: ⌘K palette, ⌘↵ run, Alt+1…8 jump to tab, Alt+W close tab (⌘W/⌘T are reserved by browsers).
- Delete: `DesktopWorkstation`, `MobileNativeShell`, unused `MobileAppShell`, unused `useToolLifecycle`, after migration.

### Phasing (each phase shippable and verified)
A. Extract `useToolSession` + `ToolPanel`; switch `/tool/[slug]` onto them (behavior-identical; e2e proves it).
B. Studio shell on desktop: rail, tabs, palette, persistence; `/dashboard` redirect.
C. Tray + Send-to + Recipes tab.
D. Mobile shell on the same panel.
E. Delete old surfaces; remove fake status strip; move the dev banner out of the way; docs.
Each phase gets its own implementation plan.

## Decisions I made (correct any)
Name "Studio"; max 8 tabs; Tray is memory-only; files never persisted; Recipes = today's playbooks inside Studio; target user = freelancer/small-business/developer mix; keep cartoon style with calmer content areas; Alt-based tab shortcuts.

## Left to the builder
Exact component props, tab overflow behavior, animation details, empty states, icon choices, pinned starter set (suggest PDF Merger, PDF Compressor, Image Compressor, Invoice generator, JSON Formatter).
