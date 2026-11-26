/** Phase 43: the phone quick row (Share & Play, Install) appears only where it helps, never on legal, account or Share & Play pages. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url);
const { showQuickRow } = jiti(path.resolve(root, 'apps/web/lib/nav.ts'));

describe('Phase 43 — where the phone quick row shows', () => {
  it('on tool pages and category pages', () => {
    for (const p of ['/tool/pdf-merger', '/categories/pdf']) assert.equal(showQuickRow(p), true, p);
  });
  it('not on the home page (it has the dock), the Studio (it has its own navigation), or the legal, account, offline and Share & Play pages', () => {
    for (const p of ['/', '/studio', '/legal/privacy', '/legal/terms', '/legal/cookies', '/legal/data-guarantee', '/account', '/offline', '/share', '/share/games', '/s/asha', '/t/abc', '/g/xyz', '/f/1', '/v/2', '/not-a-real-page']) {
      assert.equal(showQuickRow(p), false, p);
    }
  });
});
