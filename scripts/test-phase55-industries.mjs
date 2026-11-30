/**
 * Phase 55: the daily report covers every industry, not only software. The search reaches many fields (one search per
 * field), each field gets a turn when the model is given the projects, the model names each project's industry, and
 * the community sources span the same fields.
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
const D = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/discovery.ts'));
const S = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/sources.ts'));

const NOW = new Date('2026-12-01T12:00:00Z');
const SINCE = new Date(NOW.getTime() - D.WINDOW_HOURS * 3600_000);

const candidate = (name, over = {}) => ({
  url: `https://github.com/acme/${name}`, name, owner: 'acme', description: `${name} does a thing`, stars: 120, forks: 9,
  license: 'MIT', pushed_at: '2026-12-01T10:00:00Z', created_at: '2026-11-20T00:00:00Z', topics: [], homepage: null, ...over
});

/** A GitHub that returns the same repositories for every search. */
function fakeGithub(items) {
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(url);
    if (url.includes('/search/repositories')) return { ok: true, status: 200, json: async () => ({ items }) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { fetchFn, calls };
}

const repo = (name, stars) => ({
  html_url: `https://github.com/acme/${name}`, name, owner: { login: 'acme' }, description: `${name} does a thing`,
  stargazers_count: stars, forks_count: 1, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T10:00:00Z',
  created_at: '2026-11-20T00:00:00Z', topics: [], homepage: null, archived: false, fork: false
});

describe('Phase 55 — the search reaches every industry', () => {
  it('the topics name the main industries, not only software', () => {
    for (const topic of ['video-editing', 'generative-ai', 'marketing', 'fintech', 'healthcare', 'education', 'legal-tech',
      'real-estate', 'agriculture', 'logistics', 'nonprofit', 'game-development', 'photography', 'accounting']) {
      assert.ok(D.TOPICS.includes(topic), `${topic} is searched`);
    }
  });

  it('one search per topic a day, and no more than GitHub allows in a minute with a token', async () => {
    const { fetchFn, calls } = fakeGithub([]);
    await D.searchCandidates(fetchFn, undefined, SINCE);
    assert.equal(calls.filter((u) => u.includes('/search/repositories')).length, D.TOPICS.length);
    assert.ok(D.TOPICS.length <= 30, 'GitHub allows 30 searches a minute with a token');
  });

  it('a project remembers the topic it was found under', async () => {
    const { fetchFn } = fakeGithub([repo('tool', 900)]);
    const found = await D.searchCandidates(fetchFn, undefined, SINCE);
    assert.equal(found[0].found_under, D.TOPICS[0]);
  });
});

describe('Phase 55 — every field gets a turn when the model is given the projects', () => {
  it('a small project from a niche field is given to the model even when a big field has many more', () => {
    const big = Array.from({ length: 30 }, (_, i) => candidate(`big-${i}`, { stars: 9000 - i, found_under: 'developer-tools' }));
    const niche = candidate('clinic-tool', { stars: 50, found_under: 'healthcare' });
    const prompt = D.buildPrompt([...big, niche], [], NOW);
    assert.match(prompt, /clinic-tool/);
  });
});

describe('Phase 55 — the model names the industry, and the report keeps it', () => {
  it('each entry carries the industry the model gave, and General when it gave none', () => {
    const fresh = [candidate('editor'), candidate('scribe')];
    const reply = {
      repositories: [
        { url: 'https://github.com/acme/editor', name: 'editor', description: 'd', verdict: 'try now', usefulness_score: 7, industry: 'Video editing' },
        { url: 'https://github.com/acme/scribe', name: 'scribe', description: 'd', verdict: 'try now', usefulness_score: 6 }
      ]
    };
    const body = D.buildReport(reply, fresh, new Map(), NOW, []);
    assert.equal(body.repositories[0].industry, 'Video editing');
    assert.equal(body.repositories[1].industry, 'General');
  });

  it('the prompt says the report is not only about software, and asks for the industry', () => {
    const prompt = D.buildPrompt([candidate('x')], [], NOW);
    assert.match(prompt, /not only software/i);
    assert.match(prompt, /"industry"/);
  });
});

describe('Phase 55 — the community sources span the same fields', () => {
  it('the Reddit communities include the main non-software fields', () => {
    assert.ok(Array.isArray(S.REDDIT_COMMUNITIES), 'the communities are exported so they can be checked');
    for (const sub of ['VideoEditing', 'generativeAI', 'marketing', 'fintech', 'agriculture', 'gamedev', 'photography', 'selfhosted']) {
      assert.ok(S.REDDIT_COMMUNITIES.includes(sub), `${sub} is read`);
    }
  });
});
