# Studio Step A — shared tool session Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Move all run logic out of `ToolRunner` into one hook + pure helpers + one result panel, with zero behavior change, so the Studio shell (steps B–D) can reuse them.

**Architecture:** Pure helpers in `apps/web/lib/tool/session.ts` (unit-tested with node:test). `useToolSession(tool)` hook owns state/effects/handlers. `ResultPanel` is the presentational result card. `ToolRunner` becomes a thin composition. Desktop/Mobile surfaces are NOT touched here (steps B/D).

**Tech Stack:** Next.js 15, React 19, TypeScript, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-24-studio-workspace-design.md` (Architecture + Phase A)

## Global Constraints

- Behavior-identical: `/tool/[slug]` renders and behaves exactly as before (same markup classes, same Run/Reset/Copy/Download/Ctrl+Enter, same `requireAuth()` first in the run handler).
- `useToolSession` calls `requireAuth()` before `setExecuting(true)` (phase 11 test asserts this on `ToolRunner.tsx`; update that test to point at the hook file).
- New pure code has no imports from `@/` or workspace packages (so `node:test` can import the `.ts` directly). Callers pass in anything that needs the engines.
- Blob URLs created for downloads are revoked after the click (fixes a leak present in the old code).
- `pnpm typecheck`, `pnpm test` (all suites) and the 13 Playwright tests stay green.

## Review Focus

- Download with `download.content` as string, `data:` URL, `Uint8Array`, `Blob` — each yields a working file with the right name/type.
- Table output with quotes, commas, `null`/`undefined` cells exports valid CSV.
- Output with no download/table falls back to human text, never raw JSON.
- Reset after a run restores defaults AND clears output/error/time, keeps the chosen currency.
- Currency change event updates inputs; Ctrl/Cmd+Enter runs once (listener removed on unmount).
- Switching tools (prop `tool` changes) resets inputs/output and records the recent.

---

### Task 1: Pure helpers `apps/web/lib/tool/session.ts`

**Files:**
- Create: `apps/web/lib/tool/session.ts`
- Test: `scripts/test-phase12-tool-session.mjs` (create; add to `pnpm test` chain + `test:phase12`)

**Interfaces — Produces:**
- `initialInputsFor(def: { inputs: Array<{id:string;type:string;defaultValue?:any;min?:number}>; examples?: Array<{values?: Record<string,any>}> } | null, fallback: Record<string,any>, currency: string): Record<string,any>` — def present: field defaults (`defaultValue`, else `min ?? 0` for number, `false` for checkbox/toggle/boolean on first load only is NOT applied on reset — mirror the existing two code paths exactly: see ToolRunner lines 70–92 for initial and 237–257 for reset; initial sets booleans false, reset does not; expose `mode: 'initial' | 'reset'` as a 4th parameter), then `examples[0].values`, then `currency`; def null: return `fallback`.
- `resolveCopyText(output: any, humanText: () => string): string` — string output → `String(output)`; object → `output.copyText || humanText()`.
- `resolveDownload(output: any, slug: string, humanText: () => string): { filename: string; mimeType: string; content: string | Uint8Array | Blob } | null` — null when `!output`; `output.download` → `{filename, mimeType: mimeType || default-by-content, content}`; else non-empty `table` → CSV (`"`-quoted, `"` doubled, nullish → empty) named `${slug}-schedule.csv`, mime `text/csv;charset=utf-8;`; else text `output.textResult || humanText()` (or `String(output)`) named `${slug}-result.txt`, mime `text/plain;charset=utf-8;`.

- [ ] **Step 1: Write failing tests** `scripts/test-phase12-tool-session.mjs` using `await import('../apps/web/lib/tool/session.ts')`: (a) `resolveDownload` passes through `download` with Uint8Array and keeps filename; (b) table `{headers:['a','b'],rows:[['x"y',null],[1,2]]}` → content `"a","b"\n"x""y",""\n"1","2"`, filename `t-schedule.csv`; (c) no download/table, `{textResult:'hello'}` → `t-result.txt` content `hello`; (d) `null` output → null; (e) `resolveCopyText` prefers `copyText`, else calls `humanText`, string passthrough; (f) `initialInputsFor` initial vs reset booleans, number `min ?? 0`, example overrides defaults, currency set, null def returns fallback.
- [ ] **Step 2:** `node --test scripts/test-phase12-tool-session.mjs` → FAIL (module missing).
- [ ] **Step 3: Implement** the three functions exactly as above.
- [ ] **Step 4:** run → PASS; wire `test:phase12` and append to the `test` chain in root `package.json`.
- [ ] **Step 5: Commit** `refactor(tool): pure session helpers with tests`

### Task 2: `useToolSession` hook + ToolRunner uses it

**Files:**
- Create: `apps/web/hooks/useToolSession.ts`; `apps/web/lib/tool/saveFile.ts`
- Modify: `apps/web/components/ToolRunner.tsx`; `scripts/test-phase11-signin-gate.mjs` (point ToolRunner handler assertion at the hook)
- Test: `scripts/test-phase12-tool-session.mjs` (extend, source assertions)

**Interfaces — Produces:**
- `saveFile(file: { filename: string; mimeType: string; content: string | Uint8Array | Blob }): void` — creates object URL (or uses `data:` string as-is), clicks an anchor, then `URL.revokeObjectURL` for URLs it created.
- `useToolSession(tool: ToolItem): { inputs; setInputs; fieldErrors; setFieldErrors; output; setOutput; errorDetails; setErrorDetails; executing; executionTime; copied; isDragOver; setIsDragOver; resultRef: RefObject<HTMLDivElement>; toolDef; handleExecute(): Promise<void>; handleReset(): void; handleCopy(): void; handleDownload(): void; handleFileDrop(e: React.DragEvent): void }` — logic moved verbatim from ToolRunner (init effect with recents tracking, currency event listener, run handler with `requireAuth()` first, Ctrl/Cmd+Enter listener, copy/reset/download/drop) but using Task 1 helpers and `saveFile`.

- [ ] **Step 1: Write failing tests:** `ToolRunner.tsx` imports `useToolSession`, contains no `useState(`/`runToolEngine(`/`executeTool(`; the hook file contains `requireAuth()` before `setExecuting(true)`, `Ctrl`/`metaKey` shortcut, `CURRENCY_EVENT` listener with `removeEventListener`, `banao_recents_v1`; `saveFile.ts` contains `revokeObjectURL`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** hook + `saveFile`; make `ToolRunner` call `const s = useToolSession(tool)` and render from it (markup unchanged). Update the phase 11 handler-gate test to read `apps/web/hooks/useToolSession.ts` for `ToolRunner`'s entry.
- [ ] **Step 4:** `pnpm typecheck`, `pnpm test` → PASS. Manually verify in real browser (Playwright script): run Percentage Calculator, Reset, Copy, Download; run a CSV-producing tool and download; Ctrl+Enter runs once.
- [ ] **Step 5: Commit** `refactor(tool): useToolSession hook; ToolRunner consumes it`

### Task 3: `ResultPanel` component

**Files:**
- Create: `apps/web/components/tool/ResultPanel.tsx`
- Modify: `apps/web/components/ToolRunner.tsx`
- Test: extend `scripts/test-phase12-tool-session.mjs`

**Interfaces — Produces:** `ResultPanel(props: { tool: ToolItem; inputs: Record<string,any>; output: any; errorDetails: ToolErrorDetails | null; executionTime: number | null; copied: boolean; resultRef: React.RefObject<HTMLDivElement>; onCopy(): void; onDownload(): void; onReset(): void; onLoadSample(sample: Record<string,any>): void })` — the existing "Output Presentation Box" (header with Calculated chip, Copy, Download; `ToolErrorState` / `ResultViewRenderer` / `UniversalHumanResultViewer` selection) moved verbatim; renders nothing when `output === null && errorDetails === null`.

- [ ] **Step 1: Write failing test:** `ResultPanel.tsx` exists, exports `ResultPanel`, contains `aria-live="polite"`, `ToolErrorState`, `ResultViewRenderer`; `ToolRunner.tsx` imports `ResultPanel` and no longer contains `<ToolErrorState`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** by moving markup; `ToolRunner` passes session values.
- [ ] **Step 4:** `pnpm typecheck && pnpm test` PASS; build with `NEXT_PUBLIC_E2E_AUTH_BYPASS=1 pnpm build` and run `pnpm test:e2e` → 13/13 PASS; compare screenshot of `/tool/percentage-calculator` before/after (visually identical).
- [ ] **Step 5: Commit** `refactor(tool): ResultPanel extracted from ToolRunner`
