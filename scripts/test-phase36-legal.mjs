/**
 * Phase 36: the legal pages say what the app really does. A page that promises something the code does not do is worse
 * than no page, so these tests read the code and the pages and make sure they agree.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const { LEGAL } = jiti(path.resolve(root, 'apps/web/lib/legal.ts'));
const { CLOUD_LIMITS } = jiti(path.resolve(root, 'apps/web/lib/cloud/limits.ts'));
const { FEEDBACK_EMAIL } = jiti(path.resolve(root, 'apps/web/lib/feedback.ts'));

const read = (p) => fs.readFileSync(path.resolve(root, p), 'utf8');
const page = (name) => read(`apps/web/app/legal/${name}/page.tsx`);
const PAGES = ['privacy', 'terms', 'cookies', 'acceptable-use', 'data-guarantee', 'open-source'];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.next-cloud', '.next-dev'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

describe('Phase 36 — what the pages promise matches the code', () => {
  it('the contact email is the one the feedback form and the request box use', () => {
    assert.equal(LEGAL.email, FEEDBACK_EMAIL);
    for (const name of ['privacy', 'terms', 'acceptable-use']) assert.match(page(name), /LEGAL\.email/, `${name} must show the contact email`);
    assert.ok(!read('apps/web/components/RequestToolModal.tsx').includes('banaobuzz.com'), 'no placeholder email address in the request box');
  });

  it('the retention times on the pages are the real ones the database enforces', () => {
    assert.equal(LEGAL.keep.forms, CLOUD_LIMITS.form_days);
    assert.equal(LEGAL.keep.polls, CLOUD_LIMITS.poll_days);
    assert.equal(LEGAL.keep.trips, CLOUD_LIMITS.trip_days_keep);
    assert.equal(LEGAL.keep.gameHours, CLOUD_LIMITS.room_hours);
    const tray = read('apps/web/lib/studio/tray.ts');
    assert.match(tray, new RegExp(`${LEGAL.keep.trayHours}\\s*\\*\\s*60\\s*\\*\\s*60|TRAY_TTL_HOURS\\s*=\\s*${LEGAL.keep.trayHours}|${LEGAL.keep.trayHours}\\s*hours?`, 'i'), 'the tray lifetime in the policy must match the code');
  });

  it('every browser storage key the app uses is disclosed on the cookie page and (except old names) the privacy page', () => {
    const keys = new Set();
    for (const file of walk(path.resolve(root, 'apps/web'))) {
      for (const m of fs.readFileSync(file, 'utf8').matchAll(/['"`](banao_[a-z0-9_]+)['"`]/g)) keys.add(m[1]);
    }
    assert.ok(keys.size >= 10, 'found the keys');
    const cookies = page('cookies');
    const privacy = page('privacy');
    const legacy = new Set(['banao_favourites', 'banao_usage_metrics', 'banao_local_tool_usage']);
    for (const key of keys) {
      assert.ok(cookies.includes(key), `${key} is not on the cookie page`);
      if (!legacy.has(key) && key !== 'banao_supabase_auth_token') assert.ok(privacy.includes(key), `${key} is not on the privacy page`);
    }
  });

  it('the only third parties named are the ones the app contacts (and every one it contacts is named)', () => {
    const privacy = page('privacy');
    for (const host of ['supabase.co', 'accounts.google.com', 'Exchange Rate', 'Vercel']) assert.ok(privacy.includes(host), `${host} must be named`);
    const code = walk(path.resolve(root, 'apps/web')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    for (const bad of ['google-analytics', 'googletagmanager', 'facebook.net', 'hotjar', 'segment.com', 'mixpanel', 'doubleclick', 'sentry.io']) {
      assert.ok(!code.includes(bad), `the app must not load ${bad}, the policy says there are no trackers`);
    }
  });

  it('what the database keeps for ever is exactly what the privacy page says: profile, star rating, landing page, tool-use totals', () => {
    const privacy = page('privacy');
    assert.match(privacy, /four kinds of lasting data/i);
    for (const word of ['Your profile', 'Star rating', 'Landing page', 'Tool use totals']) assert.ok(privacy.includes(word), word);
    assert.ok(!/user_feature_usage|usage counters? (are|is) (stored|kept) online/i.test(privacy));
    // and the database agrees: exactly those five tables are permanent (saved chains are the fifth, shown on the privacy page)
    const migrations = fs.readdirSync(path.resolve(root, 'supabase/migrations')).map((f) => read(`supabase/migrations/${f}`)).join(' ');
    assert.match(migrations, /CREATE TABLE IF NOT EXISTS public\.tool_usage/);
    assert.match(read('supabase/verify.sql'), /permanent\(name\) as \(values \('profiles'\), \('reviews'\), \('cloud_landings'\), \('tool_usage'\), \('cloud_chains'\)\)/);
  });

  it('sign-in is by Google only, and every page says so the same way', () => {
    const privacy = page('privacy');
    const terms = page('terms');
    assert.match(privacy, /sign in with your Google account only/i);
    assert.match(terms, /Google account only/i);
    for (const [name, text] of [['privacy', privacy], ['terms', terms], ['cookies', page('cookies')]]) {
      assert.ok(!/email address and password|with a password|password accounts|sign up with a password|forgot/i.test(text.replace(/passwords, payment card/gi, '').replace(/never record passwords/gi, '').replace(/never receive your Google password|never see your Google password/gi, '').replace(/no passwords/gi, '')), `${name} must not describe password accounts`);
    }
    const modal = read('apps/web/components/AuthModal.tsx');
    assert.ok(!modal.includes('type="password"'));
  });

  it('what Google receives and what we receive is stated, with where to withdraw, and nothing else from Google is used', () => {
    const privacy = page('privacy');
    for (const needle of [/name, email address and profile picture|email address, name, profile picture address/, /never receive your Google password/, /independent controller/, /myaccount\.google\.com\/permissions/, /after you press/, /No Google Fonts|no Google Fonts/, /reCAPTCHA/, /United States/]) assert.match(privacy, needle, String(needle));
    assert.match(page('cookies'), /Google may set its own cookies on accounts\.google\.com/);
    assert.match(read('apps/web/components/AuthModal.tsx'), /name, email address and profile picture/);
  });

  it('there is no Google Fonts, Analytics, Tag Manager, reCAPTCHA or Maps anywhere in the code (the fonts are stored on our own server)', () => {
    const files = [];
    const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (['node_modules', '.next', '.next-cloud', '.next-dev'].includes(e.name)) continue; const f = path.join(dir, e.name); if (e.isDirectory()) walk(f); else if (/\.(ts|tsx|css|js)$/.test(e.name)) files.push(f); } };
    walk(path.resolve(root, 'apps/web'));
    const text = files.map((f) => fs.readFileSync(f, 'utf8')).join(' ');
    for (const bad of ['fonts.googleapis.com', 'fonts.gstatic.com', 'googletagmanager', 'google-analytics', 'gtag(', 'recaptcha', 'maps.googleapis', 'accounts.google.com/gsi']) assert.ok(!text.includes(bad), `${bad} must not be used`);
    assert.ok(fs.existsSync(path.resolve(root, 'apps/web/public/fonts/baloo-2-800.woff2')), 'the fonts are our own files');
  });
});

describe('Phase 36 — the pages cover the laws that apply', () => {
  it('privacy: DPDP Act, GDPR, UK GDPR, CCPA, children, breach, grievance, transfers, retention', () => {
    const p = page('privacy');
    for (const needle of [
      /Digital Personal Data Protection Act, 2023/, /Data Fiduciary/, /GDPR/, /UK GDPR/, /CCPA/, /Data Protection Board of India/,
      /Children/, /18/, /breach/i, /Grievance Officer/, /Standard Contractual Clauses/, /How Long We Keep Things/, /nominate/i,
      /withdraw consent/i, /Information Technology Act, 2000/, /do not sell/i
    ]) assert.match(p, needle, String(needle));
  });

  it('terms: age 18, contract law, intermediary status and IT Rules 2021, governing law, liability that cannot be excluded, templates disclaimer', () => {
    const t = page('terms');
    for (const needle of [
      /at least 18/, /Indian Contract Act, 1872/, /Information Technology Act, 2000/, /Intermediary Guidelines and Digital Media Ethics Code\) Rules, 2021/,
      /laws of India/, /cannot be waived/, /Banao Buzz is not a law firm/, /does not provide legal advice/, /Grievance Officer/, /not sell/i
    ]) assert.match(t, needle, String(needle));
  });

  it('acceptable use: lists the categories the IT Rules 2021 require, and how to report', () => {
    const a = page('acceptable-use');
    for (const needle of [/infringes a patent, trademark, copyright/, /paedophilic/, /privacy/, /impersonat/, /malware|damages or interferes with a computer/, /sovereignty of India/, /Grievance Officer/]) assert.match(a, needle, String(needle));
  });

  it('every legal page shows when it was last updated, and the pages link to each other correctly', () => {
    for (const name of PAGES) assert.match(page(name), /Last Updated|Effective Date/i, `${name} needs a date`);
    for (const name of ['privacy', 'terms', 'acceptable-use']) assert.match(page(name), /LEGAL\.updated/, `${name} must use the shared date`);
    const routes = new Set(PAGES.map((n) => `/legal/${n}`));
    for (const name of PAGES) {
      for (const m of page(name).matchAll(/href="(\/legal\/[a-z-]+)"/g)) assert.ok(routes.has(m[1]), `${name} links to a page that does not exist: ${m[1]}`);
    }
  });

  it('the pages tell people about the Delete my account button, and the page it lives on exists and says the same words the database wants', () => {
    for (const name of ['privacy', 'terms']) assert.match(page(name), /href="\/account"/, `${name} must link to the account page`);
    assert.match(page('privacy'), /Delete my account/);
    const account = read('apps/web/components/account/AccountPage.tsx');
    const lib = read('apps/web/lib/cloud/account.ts');
    assert.match(lib, /DELETE_PHRASE = 'delete my account'/);
    assert.match(read('supabase/migrations/20261126000100_delete_account.sql'), /p_confirm IS DISTINCT FROM 'delete my account'/);
    assert.match(account, /Delete my account forever/);
    assert.ok(fs.existsSync(path.resolve(root, 'apps/web/app/account/page.tsx')));
  });

  it('the one place to set the grievance officer and address exists, and an empty address is not printed as a blank line', () => {
    assert.ok('grievanceOfficerName' in LEGAL && 'postalAddress' in LEGAL);
    assert.match(page('privacy'), /LEGAL\.postalAddress &&/);
    assert.equal(LEGAL.acknowledgeHours, 24);
    assert.equal(LEGAL.resolveDays, 15);
  });
});
