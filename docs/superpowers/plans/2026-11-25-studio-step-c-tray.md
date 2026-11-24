# Studio Step C — Tray and "Send to" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** In the Studio, any result (text or file) can go to a Tray, and "Send to…" opens a compatible tool in a tab with that result already filled in, so a pro can chain tools without downloading and re-uploading.

**Architecture:** Pure `lib/studio/tray.ts` (item model, reducer, compatibility, prefill shape). `StudioShell` owns tray state and a prefill request; a small context exposes `addToTray` / `sendTo` to panels. `StudioToolPanel` shows "Send to Tray" and "Send to…" next to the result and applies incoming prefills to its session. `TrayDrawer` lists items with Download / Copy / Send to… / Remove.

**Tech Stack:** Next.js 15, React 19, TypeScript, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-24-studio-workspace-design.md` (Tray). Builds on steps A and B.

## Global Constraints

- Tray lives in memory only: never written to localStorage, never uploaded. At most 12 items (newest first; oldest dropped).
- "Compatible" comes only from the target tool's own field specs: a `textarea` (else `text`/`string`) field for text; a `file` field whose `accept` matches the item's MIME type or file extension for files. A file field with no `accept` accepts anything.
- A file prefill must have exactly the shape the upload form produces: `{ [fieldId]: bytes, __uploadedFiles: [{ name, size, bytes, dataUrl }], fileName, dataUrl }` so engines and the preview behave as if the user had uploaded it.
- Sending never auto-runs the target tool; it only fills the input. Sending clears the target tab's previous result/error.
- Sending to a tool that is already open fills that tab and activates it (no duplicate tab).
- Every control is keyboard-reachable and labelled; the Send-to menu closes on Escape and outside click; empty states say what to do next.
- Cartoon look from existing tokens; no new colors. No emoji, no decorative motion.
- `pnpm typecheck`, `pnpm test`, and Playwright e2e stay green; production-build verification before done.

## Review Focus

- A result that is a Blob / data URL / string / Uint8Array download all become valid tray files with the right bytes and name.
- A tool with BOTH a download and text (e.g. a PDF plus a summary) offers both, clearly labelled.
- Large results: no UI freeze when computing the data URL for a prefill (note the known ceiling if any).
- Sending a PDF to "Merge PDF" then running it actually merges (the prefilled file is usable by the engine, not just displayed).
- Tray with 13 additions keeps 12 and never shows duplicates by id; removing an item while its menu is open does not crash.
- Sending to a tool whose tab is open and mid-run, or already has typed inputs, behaves predictably (inputs are overwritten only for the target field; other fields kept).
- Signed-out production behavior: Send does not bypass the sign-in gate (it only fills inputs; Run is still gated).

---

### Task 1: Pure tray module

**Files:** Create `apps/web/lib/studio/tray.ts` (no imports); Test `scripts/test-phase14-studio-tray.mjs` (add `test:phase14` and to the `test` chain).

**Interfaces — Produces:**
```ts
export const MAX_TRAY_ITEMS = 12;
export interface TrayItem { id: string; kind: 'text' | 'file'; name: string; mimeType: string; text?: string; bytes?: Uint8Array; size: number; source: string; createdAt: number }
export type TrayAction = { type: 'add'; items: TrayItem[] } | { type: 'remove'; id: string } | { type: 'clear' };
export function trayReducer(items: TrayItem[], action: TrayAction): TrayItem[];   // add = newest first, capped at 12; remove/clear
export function acceptsMime(accept: string | undefined, mimeType: string, filename: string): boolean;
export interface FieldLike { id: string; label?: string; type: string; accept?: string }
export interface ToolLike { slug: string; title: string; inputs: FieldLike[] }
export function targetField(item: TrayItem, inputs: FieldLike[]): FieldLike | null;
export function compatibleTools(item: TrayItem, tools: ToolLike[], excludeSlug?: string): Array<{ slug: string; title: string; field: FieldLike }>;
export function prefillFor(item: TrayItem, field: FieldLike): Record<string, any>;
export function dataUrlToBytes(dataUrl: string): { mimeType: string; bytes: Uint8Array } | null;
export function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string;
export function resultToTrayItems(output: any, opts: { toolTitle: string; source: string; now: number; newId: () => string }): TrayItem[];
```
Semantics: `acceptsMime`: empty/undefined or `*/*` → true; otherwise any comma-separated token matches — `type/*` by prefix, `.ext` by case-insensitive filename suffix, else exact MIME (MIME compared case-insensitively, ignoring `;charset=…`). `targetField`: text item → first `textarea`, else first `text`/`string`; file item → first `file` field with `acceptsMime`. `compatibleTools` skips `excludeSlug` and tools with no target field, sorted by title. `prefillFor` text → `{ [field.id]: text }`; file → the upload shape above (dataUrl via `bytesToDataUrl`, chunked so large files don't overflow the call stack). `resultToTrayItems`: no output / `output.error` → `[]`; `output.download` with `content` as `Uint8Array`, `data:` string (decoded) or other string (UTF-8 bytes) → a file item named `download.filename`; `textResult` else `copyText` (non-empty string) → a text item named `${toolTitle} result`; Blob/ArrayBuffer contents are ignored here (the component resolves them to bytes before calling).

- [ ] **Step 1: Failing tests** (real behavior, exact values): reducer add/cap/remove/clear order; `acceptsMime` for `application/pdf`, `image/*`, `.pdf`, `.PDF` filename, `*/*`, undefined, mismatches, `application/pdf; charset=binary`; `targetField` text → textarea over text, file → matching accept, none; `compatibleTools` excludes source, sorted, skips incompatible; `prefillFor` text and file shapes (bytes identical, `__uploadedFiles[0].dataUrl` starts `data:application/pdf;base64,` and round-trips through `dataUrlToBytes`); `dataUrlToBytes` bad input → null; `bytesToDataUrl` of 100 000 bytes does not throw; `resultToTrayItems` for Uint8Array download, data URL download, string download, text-only, both (2 unique ids), error and null → `[]`.
- [ ] **Step 2:** run → FAIL (module missing). **Step 3:** implement. **Step 4:** run → PASS; wire into `pnpm test`; typecheck.
- [ ] **Step 5: Commit** `feat(studio): pure tray module`

### Task 2: Prefill support in the tool panel

**Files:** Modify `apps/web/components/studio/StudioToolPanel.tsx`; Test `scripts/test-phase14-studio-tray.mjs` (source assertions).

**Interfaces:** `StudioToolPanel` gains `prefill?: { token: number; values: Record<string, any> }`. When `prefill.token` changes it calls `setInputs(prev => ({ ...prev, ...prefill.values }))`, `setOutput(null)`, `setErrorDetails(null)`, `setFieldErrors({})`, and each token is applied exactly once (also on first mount, after the session's own initialisation).

- [ ] **Step 1: Failing test:** the panel declares `prefill`, tracks an applied token in a ref, and calls `setInputs`/`setOutput(null)`/`setErrorDetails(null)` inside an effect keyed on the token.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** typecheck + tests. **Step 5: Commit** `feat(studio): tool panel accepts a prefill`

### Task 3: Tray state, actions context, Send-to wiring in the shell

**Files:** Create `apps/web/components/studio/StudioActions.tsx` (context + hook), `SendToMenu.tsx`; Modify `StudioShell.tsx`, `StudioToolPanel.tsx`, `ResultPanel.tsx`; Test source assertions.

**Interfaces:**
- `StudioActionsContext` value: `{ addToTray(items: TrayItem[]): void; sendTo(item: TrayItem, slug: string): void; tools: ToolLike[] }`; `useStudioActions()` (returns a safe no-op default outside the Studio).
- `StudioShell`: `useReducer(trayReducer, [])`, `trayOpen` state, `prefills: Record<tabId, { token: number; values }>` (token = incrementing counter); `sendTo` computes `targetField` for the slug, `prefillFor`, opens/activates `toolTab(slug)` and stores the prefill; passes `prefill` to the matching `StudioToolPanel`; `tools` = READY tools with a definition, memoized once (`getToolDefinition(slug)?.inputs`).
- `ResultPanel` gets optional `extraActions?: React.ReactNode` rendered next to Copy/Download (no tray knowledge).
- `StudioToolPanel`: computes sendable items from `output` (resolving a Blob `download.content` to bytes first); renders `extraActions` = **Send to Tray** (adds all sendable items; shows "Sent to Tray" for 2 s) and **Send to…** (`SendToMenu`).
- `SendToMenu({ items, tools, excludeSlug, onPick(item, slug) })`: a button with `aria-haspopup="menu"`/`aria-expanded`; menu lists compatible tools per item (item name as group heading when more than one item), each entry shows tool title and the field it fills; Escape and outside click close it; arrow keys move; empty → "No tool in the library can take this yet."

- [ ] **Step 1: Failing tests:** each file/export exists; `StudioShell` uses `trayReducer`, provides `StudioActionsContext`, passes `prefill`; `ResultPanel` has `extraActions`; `StudioToolPanel` contains "Send to Tray" and `SendToMenu`; `SendToMenu` has `aria-haspopup`, `aria-expanded`, `Escape`.
- [ ] **Step 2:** FAIL → **Step 3:** implement (load `antislop:antislop-ui` first) → **Step 4:** typecheck + tests; real-browser check: run Percentage Calculator → Send to… → pick a text tool → new tab opens with the text filled. **Step 5: Commit** `feat(studio): Send to… with prefill`

### Task 4: Tray drawer

**Files:** Create `apps/web/components/studio/TrayDrawer.tsx`; Modify `TabStrip.tsx` (Tray toggle button with count), `StudioShell.tsx`; Test source assertions.

**Interfaces:** `TrayDrawer({ items, open, onClose, onRemove(id), onClear(), tools, onSendTo(item, slug) })` — right-hand panel (`role="complementary"`, `aria-label="Tray"`), each item: icon by kind, name, size/chars, source tool, buttons **Download** (files and text via `saveFile`), **Copy** (text), **Send to…**, **Remove**; header **Clear all**; empty state explains how items get here. `TabStrip` gets `trayCount` + `onToggleTray`; the button is labelled `Tray (n)` with `aria-expanded`.

- [ ] **Step 1: Failing tests:** drawer exports and labels; TabStrip has the Tray button; Shell renders the drawer.
- [ ] **Step 2:** FAIL → **Step 3:** implement → **Step 4:** typecheck + tests; real-browser check with screenshots. **Step 5: Commit** `feat(studio): Tray drawer`

### Task 5: E2E, verification, review

**Files:** Extend `tests/studio.spec.ts` (or create `tests/studio-tray.spec.ts`).

- [ ] **Step 1: e2e** — (a) run Percentage Calculator → Send to Tray → Tray shows `Tray (1)` and the item; (b) Send to… from the result opens a text-accepting tool in a new tab with the result text in its textarea and the previous tab untouched; (c) a file chain: a tool that produces a file → Send to… an `accept`-matching tool → the target shows the file name and running the target succeeds on the sent file; (d) Remove and Clear all; (e) the 13th addition keeps 12; (f) sending to an already-open tab fills it and activates it without a duplicate; (g) Tray is not persisted across reload.
- [ ] **Step 2:** production build + full e2e + repeat ×3 → all green. **Step 3:** mutation check on the file prefill shape (break it, confirm the chain test fails, restore).
- [ ] **Step 4:** independent Opus review of the whole step; fix Critical/Important in one pass; final verification. **Step 5: Commit** `test(studio): e2e for Tray and Send to`
