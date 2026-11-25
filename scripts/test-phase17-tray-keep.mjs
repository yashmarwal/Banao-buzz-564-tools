/**
 * Phase 17: the Tray keeps results for 24 hours, warns before deleting, and survives a reload.
 * Pure logic is tested here for real; the IndexedDB round trip is covered in the browser (tests/tray-keep.spec.ts).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const T = jiti(path.resolve(rootDir, 'apps/web/lib/studio/tray.ts'));

const HOUR = 3600 * 1000;
const item = (id, createdAt, extra = {}) => ({ id, kind: 'text', name: id, mimeType: 'text/plain', text: id, size: 1, source: 's', createdAt, ...extra });

describe('Phase 17 — expiry rules', () => {
  it('an item lives exactly 24 hours', () => {
    assert.equal(T.TRAY_TTL_MS, 24 * HOUR);
    const a = item('a', 1000);
    assert.equal(T.trayExpiresAt(a), 1000 + 24 * HOUR);
    assert.equal(T.isTrayExpired(a, 1000 + 24 * HOUR - 1), false);
    assert.equal(T.isTrayExpired(a, 1000 + 24 * HOUR), true);
  });

  it('"soon" means under 2 hours left, and an expired item is not "soon"', () => {
    const now = 100 * HOUR;
    const fresh = item('fresh', now);
    const soon = item('soon', now - 23 * HOUR); // 1 h left
    const edge = item('edge', now - 22 * HOUR); // exactly 2 h left
    const gone = item('gone', now - 25 * HOUR);
    assert.deepEqual(T.expiringSoon([fresh, soon, edge, gone], now).map((i) => i.id), ['soon', 'edge']);
  });

  it('time left reads naturally', () => {
    assert.equal(T.formatTimeLeft(5 * HOUR + 20 * 60000), '5 h 20 min');
    assert.equal(T.formatTimeLeft(3 * HOUR), '3 h');
    assert.equal(T.formatTimeLeft(45 * 60000), '45 min');
    assert.equal(T.formatTimeLeft(20 * 1000), 'under a minute');
    assert.equal(T.formatTimeLeft(0), 'under a minute');
  });
});

describe('Phase 17 — reducer: restore and expire', () => {
  it('restore merges saved items under the live ones, newest first, without duplicates, within the cap', () => {
    const live = [item('new', 5000)];
    const saved = [item('old', 1000), item('new', 5000), item('mid', 3000)];
    const out = T.trayReducer(live, { type: 'restore', items: saved });
    assert.deepEqual(out.map((i) => i.id), ['new', 'mid', 'old']);

    const many = Array.from({ length: 20 }, (_, i) => item(`x${i}`, i));
    assert.equal(T.trayReducer([], { type: 'restore', items: many }).length, T.MAX_TRAY_ITEMS);
  });

  it('restore of nothing new returns the same array (no pointless re-render)', () => {
    const live = [item('a', 1)];
    assert.equal(T.trayReducer(live, { type: 'restore', items: [item('a', 1)] }), live);
    assert.equal(T.trayReducer(live, { type: 'restore', items: [] }), live);
  });

  it('expire removes only the items past 24 hours, and returns the same array when nothing expired', () => {
    const now = 100 * HOUR;
    const keep = item('keep', now - HOUR);
    const dead = item('dead', now - 30 * HOUR);
    assert.deepEqual(T.trayReducer([keep, dead], { type: 'expire', now }).map((i) => i.id), ['keep']);
    const same = [keep];
    assert.equal(T.trayReducer(same, { type: 'expire', now }), same);
  });
});

describe('Phase 17 — what to write to storage', () => {
  it('diffForStorage puts new items and removes deleted ones, nothing else', () => {
    const a = item('a', 1), b = item('b', 2), c = item('c', 3);
    const diff = T.diffForStorage(new Set(['a', 'x']), [a, b, c]);
    assert.deepEqual(diff.put.map((i) => i.id), ['b', 'c']);
    assert.deepEqual(diff.remove, ['x']);
    assert.deepEqual(T.diffForStorage(new Set(['a', 'b']), [a, b]), { put: [], remove: [] });
  });

  it('sanitizeStoredItem keeps well-formed records and drops damaged ones', () => {
    const good = item('g', 5);
    assert.deepEqual(T.sanitizeStoredItem(good), good);
    const file = { id: 'f', kind: 'file', name: 'a.pdf', mimeType: 'application/pdf', bytes: new Uint8Array([1, 2]), size: 2, source: 's', createdAt: 1 };
    assert.equal(T.sanitizeStoredItem(file).size, 2);
    for (const bad of [null, 'x', {}, { ...good, id: 7 }, { ...good, kind: 'weird' }, { ...good, createdAt: 'yesterday' }, { ...good, text: undefined }, { ...file, bytes: 'nope' }]) {
      assert.equal(T.sanitizeStoredItem(bad), null, JSON.stringify(bad)?.slice(0, 60));
    }
  });
});
