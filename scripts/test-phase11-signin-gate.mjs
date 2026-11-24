/**
 * Phase 11 Verification Suite: required free sign-in gate
 * - Running a tool needs an account (Google or email+password); no guest mode
 * - Dev bypass only in `next dev` with Supabase unconfigured
 * - Every Run entry point calls requireAuth() before it starts work
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');

describe('Phase 11 — Task 1: auth core', () => {
  const auth = read('apps/web/context/AuthContext.tsx');
  const env = read('apps/web/lib/env.ts');
  const navbar = read('apps/web/components/Navbar.tsx');

  it('exposes the gate API', () => {
    for (const name of ['requireAuth', 'canRun', 'isSignedIn', 'openAuthModal', 'signUpWithPassword', 'signInWithPassword']) {
      assert.match(auth, new RegExp(`\\b${name}\\b`), `AuthContext must expose ${name}`);
    }
  });

  it('has no guest mode left', () => {
    for (const banned of ['signInWithDemo', 'isGuest', "displayName: 'Guest'", 'signInWithOtp']) {
      assert.ok(!auth.includes(banned), `AuthContext must not contain ${banned}`);
    }
  });

  it('dev bypass requires development mode AND unconfigured Supabase', () => {
    assert.match(env, /export const devAuthBypass/);
    assert.match(env, /NODE_ENV\s*===\s*'development'/);
    assert.match(env, /!isConfigured|!isSupabaseConfigured/);
  });

  it('rejects short passwords locally before any Supabase call', () => {
    const fn = auth.slice(auth.indexOf('const signUpWithPassword'));
    const guard = fn.indexOf('length < 8');
    const call = fn.indexOf('supabase.auth.signUp');
    assert.ok(guard > -1 && call > -1 && guard < call, 'length<8 guard must precede supabase.auth.signUp');
  });

  it('sign-up without a session reports confirm-email and does not sign in', () => {
    assert.match(auth, /Check your email to confirm your account/);
  });

  it('redirects back to the current page, not /', () => {
    assert.match(auth, /window\.location\.href/);
    assert.ok(!/window\.location\.origin\}\/`/.test(auth), 'must not redirect to origin root');
  });

  it('one AuthModalHost is mounted in the root layout; Navbar uses openAuthModal', () => {
    assert.match(read('apps/web/app/layout.tsx'), /<AuthModalHost\b/);
    assert.ok(!navbar.includes('<AuthModal'), 'Navbar must not render its own AuthModal');
    assert.match(navbar, /openAuthModal/);
  });
});

describe('Phase 11 — Task 2: auth modal', () => {
  const modal = read('apps/web/components/AuthModal.tsx');

  it('has no guest or magic-link path', () => {
    for (const banned of ['Continue as Guest', 'signInWithOtp', 'signInWithDemo', 'optional']) {
      assert.ok(!modal.includes(banned), `AuthModal must not contain "${banned}"`);
    }
  });

  it('offers Google plus email+password sign in and create account', () => {
    assert.match(modal, /Continue with Google/);
    assert.match(modal, /Create account/);
    assert.match(modal, /type="password"/);
    assert.match(modal, /minLength=\{8\}/);
    assert.match(modal, /signUpWithPassword/);
    assert.match(modal, /signInWithPassword/);
  });

  it('exports AuthModalHost wired to context state', () => {
    assert.match(modal, /export function AuthModalHost/);
    assert.match(modal, /authModalOpen/);
  });

  it('unconfigured + no dev bypass shows a blocking message, not a guest escape', () => {
    assert.match(modal, /Sign-in isn't set up yet/);
  });
});
