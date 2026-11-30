/**
 * Phase 54: where the daily report looks (GitHub, Hacker News, Reddit; every lead checked against GitHub), which AI
 * provider answers (Gemini, the only one), and that the job runs once a day at 05:00 IST.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const S = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/sources.ts'));
const M = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/model.ts'));
const D = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/discovery.ts'));

const json = (body, ok = true, status = 200) => ({ ok, status, json: async () => body });
const repo = (name, stars = 50) => ({
  html_url: `https://github.com/acme/${name}`, name, owner: { login: 'acme' }, description: 'x', stargazers_count: stars,
  forks_count: 1, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z', created_at: '2026-11-01T00:00:00Z', topics: [], archived: false, fork: false
});

describe('Phase 54 — links found in posts', () => {
  it('finds every GitHub repository address in a text, canonical and without repeats', () => {
    const links = S.githubLinksIn('see github.com/Acme/tool and https://github.com/acme/tool/ plus github.com/x/y.git');
    assert.deepEqual(links, ['https://github.com/Acme/tool', 'https://github.com/x/y']);
  });
});

describe('Phase 54 — the sources', () => {
  it('Hacker News and Reddit leads are kept only when GitHub confirms them', async () => {
    const fetchFn = async (url) => {
      if (url.includes('hn.algolia.com')) return json({ hits: [{ url: 'https://github.com/acme/real', title: 'Show HN', story_text: '' }, { url: 'https://github.com/acme/gone', title: '', story_text: '' }] });
      if (url.includes('reddit.com')) return json({ data: { children: [{ data: { url: 'https://github.com/acme/real', title: '', selftext: 'also github.com/acme/tiny' } }] } });
      if (url.endsWith('/repos/acme/real')) return json(repo('real', 300));
      if (url.endsWith('/repos/acme/gone')) return json({}, false, 404);
      if (url.endsWith('/repos/acme/tiny')) return json(repo('tiny', 2)); // below the star floor
      if (url.includes('/search/repositories')) return json({ items: [] });
      return json({}, false, 404);
    };
    const found = await S.collectCandidates(fetchFn, undefined, new Date('2026-11-30T00:00:00Z'));
    assert.deepEqual(found.map((c) => c.name), ['real']);
  });

  it('a source that does not answer is skipped, not fatal', async () => {
    const fetchFn = async (url) => {
      if (url.includes('search/repositories')) return json({ items: [repo('fromsearch', 80)] });
      throw new Error('network down');
    };
    const found = await S.collectCandidates(fetchFn, undefined, new Date('2026-11-30T00:00:00Z'));
    assert.deepEqual(found.map((c) => c.name), ['fromsearch']);
  });

  it('GitHub search results are kept, and the same project from another source is not listed twice', async () => {
    const fetchFn = async (url) => {
      if (url.includes('hn.algolia.com')) return json({ hits: [{ url: 'https://github.com/acme/dup', title: '', story_text: '' }] });
      if (url.includes('search/repositories')) return json({ items: [repo('dup', 90)] });
      if (url.endsWith('/repos/acme/dup')) return json(repo('dup', 90));
      return json({ items: [] });
    };
    const found = await S.collectCandidates(fetchFn, undefined, new Date('2026-11-30T00:00:00Z'));
    assert.equal(found.filter((c) => c.name === 'dup').length, 1);
  });
});

describe('Phase 54 — the research model is Gemini', () => {
  const answer = (text) => json({ candidates: [{ content: { parts: [{ text }] } }] });

  it('Gemini answers, and its reply text is returned', async () => {
    const out = await M.askModel('hello', { GEMINI_API_KEY: 'g' }, async () => answer('{"ok":1}'));
    assert.equal(out.provider, 'gemini');
    assert.equal(out.text, '{"ok":1}');
  });

  it('the request goes to Gemini with its key, and asks for JSON', async () => {
    let seen;
    await M.askModel('hello', { GEMINI_API_KEY: 'g' }, async (url, init) => { seen = { url, init }; return answer('{}'); });
    assert.match(seen.url, /generativelanguage\.googleapis\.com/);
    assert.equal(seen.init.headers['x-goog-api-key'], 'g');
    assert.equal(JSON.parse(seen.init.body).generationConfig.responseMimeType, 'application/json');
  });

  it('with no Gemini key, the run says so plainly and asks nothing', async () => {
    let called = false;
    await assert.rejects(M.askModel('hello', {}, async () => { called = true; return answer('{}'); }), /GEMINI_API_KEY/);
    assert.equal(called, false);
  });

  it('hidden reasoning is off and the output room fits a full report, so the JSON is not cut short', async () => {
    let seen;
    await M.askModel('hello', { GEMINI_API_KEY: 'g' }, async (url, init) => { seen = JSON.parse(init.body); return answer('{}'); });
    assert.equal(seen.generationConfig.thinkingConfig.thinkingBudget, 0);
    // a 25-project report ran to about 8,200 tokens on the old 8,192 limit
    assert.ok(seen.generationConfig.maxOutputTokens >= 32768);
  });

  it('when Gemini refuses (for example its free quota is used up), the run reports it', async () => {
    await assert.rejects(M.askModel('hello', { GEMINI_API_KEY: 'g' }, async () => json({ error: 'quota' }, false, 429)), /Gemini answered 429/);
  });

  it('a reply with no text is an error, not an empty report', async () => {
    await assert.rejects(M.askModel('hello', { GEMINI_API_KEY: 'g' }, async () => answer('   ')), /no text/);
  });

  it('the daily report window is one day', () => {
    assert.equal(D.WINDOW_HOURS, 24);
  });
});

describe('Phase 54 — the schedule', () => {
  it('runs once a day at 05:00 India time (23:30 UTC the day before)', () => {
    const vercel = JSON.parse(fs.readFileSync(path.resolve(rootDir, 'vercel.json'), 'utf8'));
    const cron = vercel.crons.find((c) => c.path === '/api/discover/run');
    assert.ok(cron, 'the report job is scheduled');
    assert.equal(cron.schedule, '30 23 * * *');
    assert.equal(vercel.crons.filter((c) => c.path === '/api/discover/run').length, 1, 'once, not several times');
    // 23:30 UTC + 5h30m IST offset = 05:00 IST
    const utc = new Date('2026-12-01T23:30:00Z');
    const ist = new Date(utc.getTime() + 5.5 * 3600_000);
    assert.equal(ist.getUTCHours(), 5);
    assert.equal(ist.getUTCMinutes(), 0);
  });
});
