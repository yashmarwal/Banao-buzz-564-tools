# Sign-in Gate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Require a signed-in account (Google or email+password) to run any tool; remove guest mode; allow Run in local dev without Supabase keys.

**Architecture:** `AuthContext` owns the single `AuthModal` and exposes `requireAuth()`; every Run handler calls it first. Gate decision = signed in OR dev bypass (`NODE_ENV==='development'` and Supabase unconfigured).

**Tech Stack:** Next.js 15, React 19, `@supabase/supabase-js`, node:test source-assertion suites, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-24-signin-gate-design.md`

## Global Constraints

- No guest mode: remove `signInWithDemo`, `isGuest`, "Continue as Guest", fake `Guest` user.
- Dev bypass only when `process.env.NODE_ENV === 'development'` AND Supabase not configured. Production + unconfigured = Run blocked with message "Sign-in isn't set up yet."
- Password minimum length 8, checked before any network call.
- Redirect after OAuth/email-confirm = current page URL (`window.location.href`), not `/`.
- Tool pages stay public (no middleware, no page-level gating).
- `pnpm typecheck` and `pnpm test` stay green after every task.

## Review Focus

- Production build, no Supabase keys, signed out: Run shows a blocking message, never a silent no-op.
- Sign-up with email confirmation on: `signUp` returns no session → show "confirm your email", do not mark signed in.
- Password under 8 chars: rejected client-side, no Supabase call.
- Sign out while on a tool page: next Run opens the modal again.
- Studio: both `runSelected` and `runStack` are gated (easy to gate only one).
- OAuth redirect loses typed inputs; password sign-in keeps them (accepted, documented in modal copy-free).

---

### Task 1: Auth core — gate state, password auth, single modal

**Files:**
- Modify: `apps/web/lib/env.ts` (add `devAuthBypass`)
- Modify: `apps/web/context/AuthContext.tsx`
- Modify: `apps/web/lib/supabase.ts` (facade: add `signUp`, `signInWithPassword` stubs returning the "not configured" error)
- Modify: `apps/web/components/Navbar.tsx` (use `openAuthModal`, drop its own `AuthModal`)
- Test: `scripts/test-phase11-signin-gate.mjs` (create)

**Interfaces:**
- Produces in `env.ts`: `export const devAuthBypass: boolean`
- Produces in `AuthContext`: `isSignedIn: boolean`, `canRun: boolean`, `openAuthModal(): void`, `requireAuth(): boolean` (true = may run; false = modal opened), `signUpWithPassword(email: string, password: string): Promise<{ error?: string; message?: string }>`, `signInWithPassword(email: string, password: string): Promise<{ error?: string }>`, `signInWithGoogle(): Promise<{ error?: string }>`. Removes: `isGuest`, `signIn`, `signUp`, `signInWithOtp`, `signInWithDemo`.
- `AuthProvider` renders `<AuthModal isOpen onClose />` once.

- [ ] **Step 1: Write failing tests** in `scripts/test-phase11-signin-gate.mjs` (node:test, read source files like phase5 does): assert `AuthContext.tsx` contains `requireAuth`, `signUpWithPassword`, `signInWithPassword`, `devAuthBypass`; does NOT contain `signInWithDemo`, `isGuest`, `displayName: 'Guest'`; `env.ts` exports `devAuthBypass` with `NODE_ENV === 'development'`; `Navbar.tsx` does not import `AuthModal`; `signInWithGoogle` redirect uses `window.location.href`.
- [ ] **Step 2:** `node --test scripts/test-phase11-signin-gate.mjs` → FAIL.
- [ ] **Step 3: Implement** the interfaces above. `canRun = isSignedIn || devAuthBypass`. `requireAuth()` returns `canRun`, else calls `openAuthModal()` and returns false. `signUpWithPassword` rejects `password.length < 8` locally; if Supabase returns no `session`, return `{ message: 'Check your email to confirm your account' }`. Keep `recordToolUsage` local-first, sync only when `isSignedIn`.
- [ ] **Step 4:** run the new suite → PASS; fix Phase 5 test lines 408-412 (guest assertions) to assert the new no-guest rules; run `pnpm typecheck`.
- [ ] **Step 5: Commit** `feat(auth): require sign-in to run tools; password + google; remove guest mode`

### Task 2: Auth modal UI (cartoon style)

**Files:**
- Modify: `apps/web/components/AuthModal.tsx`
- Test: extend `scripts/test-phase11-signin-gate.mjs`

**Interfaces:** Consumes Task 1 context. Props unchanged (`isOpen`, `onClose`).

- [ ] **Step 1: Failing test:** `AuthModal.tsx` has no `Continue as Guest`, no `signInWithOtp`, no "optional"; contains tabs/text for "Sign in" and "Create account", a password input (`type="password"`, `minLength={8}`), "Continue with Google".
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** Google button + email/password form with Sign in / Create account toggle, error and confirm-email message states. When `!isConfigured` and not dev bypass show "Sign-in isn't set up yet." (no guest button). Reuse existing `pop-*`/`shadow-toon` classes from `PlaybookStudio`.
- [ ] **Step 4:** run suite → PASS; `pnpm typecheck`.
- [ ] **Step 5: Commit** `feat(auth): cartoon sign-in modal with google and password`

### Task 3: Gate every Run entry point + dev banner

**Files:**
- Modify: `apps/web/components/ToolRunner.tsx` (`handleExecute`, ~line 133)
- Modify: `apps/web/components/surfaces/desktop/DesktopWorkstation.tsx` (`handleExecute`, ~224)
- Modify: `apps/web/components/surfaces/mobile/MobileNativeShell.tsx` (`handleExecute`, ~152)
- Modify: `apps/web/components/studio/PlaybookStudio.tsx` (`runSelected` ~226, `runStack` ~250)
- Create: `apps/web/components/DevAuthBanner.tsx`; render in `AuthProvider` when `devAuthBypass && !isSignedIn`
- Test: extend `scripts/test-phase11-signin-gate.mjs`

**Interfaces:** Consumes `requireAuth()` from `useAuth()`.

- [ ] **Step 1: Failing test:** each of the 5 handlers' source contains `requireAuth()` before `setExecuting(true)`/`setRunning(true)`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** `if (!requireAuth()) return;` as first statement in each handler. Banner text: "Dev mode: sign-in not configured — tools run without login."
- [ ] **Step 4:** run suite → PASS; `pnpm typecheck`; `pnpm test`.
- [ ] **Step 5: Commit** `feat(auth): gate all run actions behind sign-in`

### Task 4: Copy, docs, legal, e2e

**Files:**
- Modify: `apps/web/app/page.tsx` (lines ~242, 306, 872), `apps/web/app/tool/[slug]/page.tsx:92`, `apps/web/app/legal/{privacy,terms,cookies}/page.tsx`, `README.md` (lines 11-12, 51 + short "Auth setup later" checklist: Supabase URL/anon key env, Google provider, redirect URL allowlist, custom SMTP)
- Modify: `scripts/test-phase7-truthful-copy-legal.mjs` (guest-section assertions → account-based), `tests/workflows.spec.ts` Workflow 10 (dev bypass: tools run without credentials, no guest button)

- [ ] **Step 1:** update the Phase 7 and Workflow 10 assertions to the new truth; run → FAIL against old copy.
- [ ] **Step 2: Implement** copy: "Free forever. Create a free account (Google or email) to run tools — no payment, no watermark." Privacy page: drop "Guest (Anonymous) Users" section, state what an account stores (email, user ID, usage counters).
- [ ] **Step 3:** `pnpm typecheck && pnpm test` → all PASS; run `pnpm test:e2e -g "Workflow 10"` against dev server.
- [ ] **Step 4: Commit** `docs/copy: reflect required free sign-in`
