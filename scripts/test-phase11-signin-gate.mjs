/**
 * Phase 11 Verification Suite: required free sign-in gate
 * - Running a tool needs an account, and sign-in is by Google only (no passwords, no separate sign-up); no guest mode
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
    for (const name of ['requireAuth', 'canRun', 'isSignedIn', 'openAuthModal', 'signInWithGoogle']) {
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
    // once Supabase is configured the bypass applies only in development, and only with the explicit local switch
    assert.match(line, /NODE_ENV\s*===\s*'development'\s*&&\s*process\.env\.NEXT_PUBLIC_DEV_SKIP_SIGNIN\s*===\s*'1'/, 'with Supabase configured, the bypass needs development mode and the local switch');
    assert.match(read('playwright.config.ts'), /NEXT_PUBLIC_E2E_AUTH_BYPASS/);
  });

  it('has no password sign-up, sign-in, reset or recovery anywhere in the app', () => {
    for (const gone of ['signUpWithPassword', 'resetPasswordForEmail', 'PASSWORD_RECOVERY', 'updatePassword', 'recoveryMode', 'Check your email to confirm']) {
      assert.ok(!auth.includes(gone), `AuthContext must not contain ${gone}`);
    }
    assert.ok(!read('apps/web/lib/supabase.ts').includes('resetPasswordForEmail'));
  });

  it('the only email sign-in is the test one for a backend on this computer, and it refuses to do anything on a real project', () => {
    const fn = auth.slice(auth.indexOf('const signInForLocalTesting'));
    const guard = fn.indexOf('if (!isLocalBackend)');
    const call = fn.indexOf('supabase.auth.signInWithPassword');
    assert.ok(guard > -1 && call > -1 && guard < call, 'the local-only guard must come before any email sign-in call');
    assert.match(env, /export const isLocalBackend[\s\S]*localhost\|127\\.0\\.0\\.1/);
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

  it('offers Google only: no password field, no create-account step, no forgotten-password link', () => {
    assert.match(modal, /Continue with Google/);
    for (const gone of ['Create account', 'type="password"', 'Forgot password', 'signUpWithPassword', 'signInWithPassword', 'Choose a new password']) {
      assert.ok(!modal.includes(gone), `AuthModal must not contain ${gone}`);
    }
  });

  it('says before the button is pressed what Google shares, and links the Terms and Privacy Policy', () => {
    assert.match(modal, /name, email address and profile picture/);
    assert.match(modal, /never see your Google password/);
    assert.match(modal, /href="\/legal\/terms"/);
    assert.match(modal, /href="\/legal\/privacy"/);
  });

  it('the test sign-in by email is shown only for a backend on this computer', () => {
    assert.match(modal, /isLocalBackend &&/);
    assert.match(modal, /This computer only/);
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
    ['apps/web/hooks/useToolSession.ts', 'const handleExecute =', 'setExecuting(true)'],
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
    assert.match(p, /Star rating/);
    assert.doesNotMatch(p, /user_feature_usage/, 'usage counters are no longer kept online');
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

  it('Terms does not claim usage counters follow you across devices (nothing reads them back)', () => {
    assert.ok(!/follow you across devices/i.test(read('apps/web/app/legal/terms/page.tsx')));
  });
});
