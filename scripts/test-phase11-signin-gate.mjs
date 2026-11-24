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

  it('e2e test builds can opt in via NEXT_PUBLIC_E2E_AUTH_BYPASS, still only when Supabase is unconfigured', () => {
    const line = env.slice(env.indexOf('export const devAuthBypass'));
    assert.match(line, /NEXT_PUBLIC_E2E_AUTH_BYPASS\s*===\s*'1'/);
    assert.match(line, /&&\s*!isSupabaseConfigured/, 'bypass must never apply once Supabase is configured');
    assert.match(read('playwright.config.ts'), /NEXT_PUBLIC_E2E_AUTH_BYPASS/);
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

describe('Phase 11 — Task 3: every Run entry point is gated', () => {
  const handlers = [
    ['apps/web/components/ToolRunner.tsx', 'const handleExecute =', 'setExecuting(true)'],
    ['apps/web/components/surfaces/desktop/DesktopWorkstation.tsx', 'const handleExecute =', 'setExecuting(true)'],
    ['apps/web/components/surfaces/mobile/MobileNativeShell.tsx', 'const handleExecute =', 'setExecuting(true)'],
    ['apps/web/components/studio/PlaybookStudio.tsx', 'const runSelected', 'setRunning(true)'],
    ['apps/web/components/studio/PlaybookStudio.tsx', 'const runStack', 'setRunning(true)']
  ];

  for (const [file, start, work] of handlers) {
    it(`${path.basename(file)} ${start.replace('const ', '')} calls requireAuth() before starting work`, () => {
      const src = read(file);
      const from = src.indexOf(start);
      assert.ok(from > -1, `${start} not found in ${file}`);
      const body = src.slice(from, from + 600);
      const gate = body.indexOf('requireAuth()');
      const go = body.indexOf(work);
      assert.ok(gate > -1, 'requireAuth() missing');
      assert.ok(go === -1 || gate < go, 'requireAuth() must come before the work starts');
    });
  }

  it('DevAuthBanner is shown only for the dev bypass', () => {
    const banner = read('apps/web/components/DevAuthBanner.tsx');
    assert.match(banner, /devAuthBypass/);
    assert.match(banner, /sign-in not configured/i);
    assert.match(read('apps/web/app/layout.tsx'), /<DevAuthBanner\b/);
  });
});

describe('Phase 11 — Task 4: copy tells the truth about required free sign-in', () => {
  const files = [
    'apps/web/app/page.tsx',
    'apps/web/app/tool/[slug]/page.tsx',
    'apps/web/app/legal/privacy/page.tsx',
    'apps/web/app/legal/terms/page.tsx',
    'apps/web/app/legal/cookies/page.tsx',
    'apps/web/components/Footer.tsx',
    'apps/web/components/InteractiveTourHero.tsx',
    'README.md'
  ];
  const banned = [
    /no sign-up requirement/i,
    /No sign-up,/i,
    /no sign-up wall/i,
    /do not need to register or sign in/i,
    /Do I need an account\?[\s\S]{0,40}a: 'No\./,
    /User Accounts \(Optional\)/i,
    /Guest \(Anonymous\) Users/i,
    /for guest users/i,
    /Guest-first/i,
    /completely optional/i,
    /No account needed/i,
    /no account wall/i,
    /No accounts, no queues/i,
    /No signups/i,
    /<dt[^>]*>Sign-up<\/dt>[\s\S]{0,120}Not required/
  ];

  for (const file of files) {
    it(`${file} has no guest-mode or optional-account claims`, () => {
      const src = read(file);
      for (const re of banned) assert.ok(!re.test(src), `${file} still matches ${re}`);
    });
  }

  it('landing FAQ says a free account is needed to run tools', () => {
    assert.match(read('apps/web/app/page.tsx'), /free account/i);
  });

  it('privacy page describes what an account stores', () => {
    const p = read('apps/web/app/legal/privacy/page.tsx');
    assert.match(p, /On Your Device/);
    assert.match(p, /user_feature_usage/);
  });
});

describe('Phase 11 — Final review fixes', () => {
  const auth = read('apps/web/context/AuthContext.tsx');
  const modal = read('apps/web/components/AuthModal.tsx');

  it('CI builds with the e2e bypass flag so tool e2e tests can run', () => {
    const ci = read('.github/workflows/ci.yml');
    const step = ci.slice(ci.indexOf('Production Next.js Build'), ci.indexOf('Install Playwright Chromium'));
    assert.match(step, /NEXT_PUBLIC_E2E_AUTH_BYPASS:\s*'1'/);
  });

  it('offline PWA: a stored session keeps you signed in when the token cannot refresh offline', () => {
    assert.match(auth, /navigator\.onLine/);
    assert.match(auth, /banao_supabase_auth_token/);
    // both the initial getSession path and the auth-state listener must use the same resolver
    assert.equal((auth.match(/resolveUser\(/g) || []).length >= 3, true, 'resolveUser defined and used in getSession + listener');
  });

  it('password accounts can reset a forgotten password', () => {
    assert.match(modal, /Forgot password\?/);
    assert.match(auth, /resetPasswordForEmail/);
    assert.match(auth, /PASSWORD_RECOVERY/);
    assert.match(auth, /updateUser\(\{\s*password/);
    assert.match(modal, /Choose a new password/);
    assert.match(read('apps/web/lib/supabase.ts'), /resetPasswordForEmail/);
  });

  it('Terms does not claim usage counters follow you across devices (nothing reads them back)', () => {
    assert.ok(!/follow you across devices/i.test(read('apps/web/app/legal/terms/page.tsx')));
  });
});
