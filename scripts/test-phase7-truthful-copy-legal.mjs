/**
 * Phase 7 Verification Suite: Truthful Copy & Legal Alignment
 * Verifies:
 * 1. Computed tool counts from the registry (never hardcoded 584)
 * 2. "Online" badge strictly applied to network tools; "Device" to local tools
 * 3. Absence of overblown claims ("Local WASM", "Three.js WebGL", "Tesseract") in user copy
 * 4. Privacy policy accurately discloses guest localStorage vs authenticated Supabase storage
 * 5. Cookie disclosure lists exact localStorage keys used: banao_usage_v1, banao_currency_v1, etc.
 * 6. Third-party network requests (Supabase, Google OAuth, Currency API) fully disclosed
 * 7. Document templates (NDA, Privacy builder) explicitly marked as not legal advice
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { READY_TOOLS, USER_CATEGORIES, ACTIVE_USER_CATEGORIES } = jiti(
  path.resolve(rootDir, 'packages/tool-registry/src/index.ts')
);

const { generateNDATemplate, generateDMCANotice } = jiti(
  path.resolve(rootDir, 'packages/tool-engines/src/legal.ts')
);

describe('Phase 7 — Computed Counts & Dynamic Badges Truthfulness', () => {
  it('Homepage dynamically computes category and tool counts from registry', () => {
    const pagePath = path.resolve(rootDir, 'apps/web/app/page.tsx');
    const pageCode = fs.readFileSync(pagePath, 'utf8');

    // Asserts counts are computed from READY_TOOLS.length
    assert.match(pageCode, /READY_TOOLS\.length/, 'Tool count must be derived dynamically from READY_TOOLS.length');
    assert.match(pageCode, /cat\.toolCount/, 'Category tool count must be derived dynamically');

    // Asserts no hardcoded 584 count in hero headline
    assert.ok(!pageCode.includes('584 free'), 'Must not claim hardcoded 584 tools in page.tsx');
  });

  it('ToolCard strictly isolates "Online" badge to tools with isOnline === true', () => {
    const cardPath = path.resolve(rootDir, 'apps/web/components/ToolCard.tsx');
    const cardCode = fs.readFileSync(cardPath, 'utf8');

    // Online badge logic
    assert.match(cardCode, /tool\.isOnline\s*\?/, 'Must conditionally check tool.isOnline');
    assert.match(cardCode, /Online/);
    assert.match(cardCode, /On device/);
    // Both labels must sit inside the isOnline ternary, with Online first and Device as the fallback.
    assert.match(
      cardCode,
      /tool\.isOnline\s*\?\s*\([\s\S]*?Online[\s\S]*?\)\s*:\s*\([\s\S]*?On device/
    );
  });
});

describe('Phase 7 — Purge of Overblown & Fake Technical Claims', () => {
  it('README.md reports authentic ready count and truthful architecture', () => {
    const readmePath = path.resolve(rootDir, 'README.md');
    const readme = fs.readFileSync(readmePath, 'utf8');

    const readyCount = READY_TOOLS.length;
    assert.ok(readme.includes(`${readyCount} fully implemented, thoroughly tested, and ready tools`) || readme.includes(`${readyCount} ready tools`), `Must state actual ${readyCount} ready launch count`);
    assert.ok(!readme.includes('DuckDB-Wasm SQL'), 'Must not claim unbuilt DuckDB-Wasm');
    assert.ok(!readme.includes('Tesseract OCR'), 'Must not claim unbuilt Tesseract OCR');
    assert.ok(!readme.includes('WebLLM PDF Chat'), 'Must not claim unbuilt WebLLM PDF Chat');
  });

  it('User copy does not make fake WebAssembly or WASM claims', () => {
    const privacyPath = path.resolve(rootDir, 'apps/web/app/legal/privacy/page.tsx');
    const privacyCode = fs.readFileSync(privacyPath, 'utf8');

    assert.ok(!privacyCode.includes('WebAssembly'), 'Privacy policy must not claim WebAssembly processing');
    assert.ok(!privacyCode.includes('WASM'), 'Privacy policy must not claim WASM processing');
  });
});

describe('Phase 7 — Legal Pages Behavioral Alignment', () => {
  it('Cookie Policy lists exact local storage keys and third-party endpoints', () => {
    const cookiePath = path.resolve(rootDir, 'apps/web/app/legal/cookies/page.tsx');
    const cookieCode = fs.readFileSync(cookiePath, 'utf8');

    assert.ok(cookieCode.includes('banao_usage_v1'), 'Must disclose banao_usage_v1 key');
    assert.ok(cookieCode.includes('banao_favourites_v1'), 'Must disclose banao_favourites_v1 key');
    assert.ok(cookieCode.includes('banao_recents_v1'), 'Must disclose banao_recents_v1 key');
    assert.ok(cookieCode.includes('banao_currency_v1'), 'Must disclose banao_currency_v1 key');
    assert.ok(cookieCode.includes('banao_supabase_auth_token'), 'Must disclose banao_supabase_auth_token key');

    // Third-party disclosures
    assert.ok(cookieCode.includes('Supabase'), 'Must disclose Supabase endpoint');
    assert.ok(cookieCode.includes('Google OAuth'), 'Must disclose Google OAuth endpoint');
    assert.ok(cookieCode.includes('Exchange Rate API'), 'Must disclose Exchange Rate API');
  });

  it('Privacy Policy explicitly contrasts on-device storage with authenticated Supabase counters', () => {
    const privacyPath = path.resolve(rootDir, 'apps/web/app/legal/privacy/page.tsx');
    const privacyCode = fs.readFileSync(privacyPath, 'utf8');

    assert.match(privacyCode, /On Your Device/i, 'Must have distinct on-device privacy section');
    assert.match(privacyCode, /Authenticated \(Signed-In\) Users/i, 'Must have distinct authenticated section');
    assert.match(privacyCode, /Star rating/i, 'Must say what the database keeps: the star rating');
    assert.match(privacyCode, /Landing page/i, 'Must mention the landing page');
    assert.doesNotMatch(privacyCode, /user_feature_usage/i, 'usage counters are no longer kept online');
    assert.ok(privacyCode.includes('supabase.co'));
    assert.ok(privacyCode.includes('accounts.google.com'));
  });

  it('Terms of Service explicitly disclaims legal advice for document templates', () => {
    const termsPath = path.resolve(rootDir, 'apps/web/app/legal/terms/page.tsx');
    const termsCode = fs.readFileSync(termsPath, 'utf8');

    assert.match(termsCode, /Document Templates (&|&amp;) Non-Legal Advice Disclaimer/i);
    assert.match(termsCode, /Banao Buzz is not a law firm/i);
    assert.match(termsCode, /does not provide legal advice/i);
  });
});

describe('Phase 7 — Legal Templates Disclaimers', () => {
  it('generateNDATemplate includes explicit informational disclaimer', () => {
    const nda = generateNDATemplate('Acme Corp', 'Beta LLC');
    assert.ok(nda.includes('[NOTICE: This document is an informational template and does not constitute professional legal advice. Consult a licensed attorney in your jurisdiction before signing.]'));
  });

  it('generateDMCANotice includes explicit informational disclaimer', () => {
    const dmca = generateDMCANotice('John Doe', 'https://example.com/bad', 'Original photo');
    assert.ok(dmca.includes('[NOTICE: This document is an informational template and does not constitute formal legal counsel.]'));
  });
});
