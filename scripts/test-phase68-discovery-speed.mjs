/**
 * Phase 68: the daily report finishes inside the serverless time limit. GitHub searches and repository checks run a few
 * at a time (not one after another), keep their order, and one failed call does not stop the rest. The route asks for
 * the longest time every Vercel plan allows.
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
const D = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/discovery.ts'));
const S = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/sources.ts'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (body, ok = true, status = 200) => ({ ok, status, json: async () => body });
const repo = (name, stars = 50) => ({
  html_url: `https://github.com/acme/${name}`, name, owner: { login: 'acme' }, description: 'x', stargazers_count: stars,
  forks_count: 1, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z', created_at: '2026-11-01T00:00:00Z', topics: [], archived: false, fork: false
});

/** A fake fetch that records how many calls are running at the same time. */
function trackedFetch(handler, ms = 5) {
  let running = 0;
  let peak = 0;
  const fn = async (url, init) => {
    running++;
    peak = Math.max(peak, running);
    try {
      await wait(ms);
      return await handler(url, init);
    } finally {
      running--;
    }
  };
  return { fn, peak: () => peak };
}

describe('Phase 68 — running several calls at once', () => {
  it('mapLimit keeps the results in the order of the items', async () => {
    const out = await D.mapLimit([1, 2, 3, 4, 5], 2, async (n) => { await wait(10 - n); return n * 10; });
    assert.deepEqual(out, [10, 20, 30, 40, 50]);
  });

  it('mapLimit never runs more than the limit at once, and does run more than one', async () => {
    let running = 0;
    let peak = 0;
    await D.mapLimit(Array.from({ length: 12 }, (_, i) => i), 3, async () => {
      running++;
      peak = Math.max(peak, running);
      await wait(5);
      running--;
    });
    assert.equal(peak, 3);
  });

  it('mapLimit with no items returns no results and does not hang', async () => {
    assert.deepEqual(await D.mapLimit([], 4, async () => 1), []);
  });

  it('GitHub topic searches run together, not one after another', async () => {
    const tracked = trackedFetch(async () => json({ items: [] }));
    await D.searchCandidates(tracked.fn, undefined, new Date('2026-11-30T00:00:00Z'), ['a', 'b', 'c', 'd', 'e', 'f']);
    assert.ok(tracked.peak() > 1, 'searches must overlap');
    assert.ok(tracked.peak() <= D.SEARCH_CONCURRENCY, 'and stay within the limit');
  });

  it('one failed search does not stop the others, and the candidates are the same as before', async () => {
    const fetchFn = async (url) => {
      if (url.includes('topic%3Aa%20')) throw new Error('network down');
      if (url.includes('topic%3Ab%20')) return json({ items: [repo('kept', 90)] });
      return json({ items: [repo('other', 60)] });
    };
    const found = await D.searchCandidates(fetchFn, undefined, new Date('2026-11-30T00:00:00Z'), ['a', 'b', 'c']);
    assert.deepEqual(found.map((c) => c.name), ['kept', 'other']);
    assert.equal(found[0].found_under, 'b');
    assert.equal(found[1].found_under, 'c');
  });

  it('repository checks for leads run together and still keep only the confirmed ones', async () => {
    const leads = Array.from({ length: 12 }, (_, i) => `https://github.com/lead/p${i}`);
    const posts = { hits: [{ url: leads.join(' '), title: '', story_text: '' }] };
    const tracked = trackedFetch(async (url) => {
      if (url.includes('hn.algolia.com')) return json(posts);
      if (url.includes('reddit.com')) return json({ data: { children: [] } });
      if (url.includes('api.github.com/search')) return json({ items: [] });
      const name = url.split('/').pop();
      return name === 'p0' ? json({}, false, 404) : json(repo(name, 30));
    });
    const found = await S.collectCandidates(tracked.fn, undefined, new Date('2026-11-30T00:00:00Z'));
    assert.equal(found.length, 11, 'the one GitHub did not confirm is left out');
    assert.ok(tracked.peak() > 1, 'the checks overlap');
  });
});

describe('Phase 68 — the time limit', () => {
  const route = fs.readFileSync(path.resolve(rootDir, 'apps/web/app/api/discover/run/route.ts'), 'utf8');

  it('the daily route asks for 60 seconds, the longest every Vercel plan allows', () => {
    assert.match(route, /export const maxDuration = 60;/);
  });

  it('the daily route is still only callable with CRON_SECRET', () => {
    assert.match(route, /Bearer \$\{secret\}/);
  });
});
