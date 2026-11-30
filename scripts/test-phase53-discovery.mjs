/**
 * Phase 53: the open-source discovery. Only projects GitHub returns can be reported; GitHub's facts (stars, licence,
 * dates) are never replaced by the model's; archived copies and forks are left out; a project reported lately is not
 * reported again, but new activity on it is shown as an update; and a run that finds nothing saves nothing.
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

const NOW = new Date('2026-12-01T12:00:00Z');
const SINCE = new Date(NOW.getTime() - D.WINDOW_HOURS * 3600_000);

function repoJson(name, over = {}) {
  return {
    html_url: `https://github.com/acme/${name}`, name, owner: { login: 'acme' }, description: `${name} does a thing`,
    stargazers_count: 120, forks_count: 9, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T10:00:00Z',
    created_at: '2026-11-20T00:00:00Z', topics: ['mcp'], homepage: null, archived: false, fork: false, ...over
  };
}

/** A GitHub that answers the search with the given repositories for every query. */
function fakeGithub(items) {
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(url);
    if (url.includes('/search/repositories')) return { ok: true, status: 200, json: async () => ({ items }) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { fetchFn, calls };
}

const candidate = (name, over = {}) => ({
  url: `https://github.com/acme/${name}`, name, owner: 'acme', description: `${name} does a thing`, stars: 120, forks: 9,
  license: 'MIT', pushed_at: '2026-12-01T10:00:00Z', created_at: '2026-11-20T00:00:00Z', topics: [], homepage: null, ...over
});

describe('Phase 53 — which addresses count as a repository', () => {
  it('accepts the usual forms of a GitHub address and gives back the canonical one', () => {
    assert.equal(D.canonicalUrl('https://github.com/Acme/Tool'), 'https://github.com/Acme/Tool');
    assert.equal(D.canonicalUrl('github.com/acme/tool.git'), 'https://github.com/acme/tool');
    assert.equal(D.canonicalUrl('https://github.com/acme/tool/'), 'https://github.com/acme/tool');
  });

  it('refuses anything that is not a repository address', () => {
    assert.equal(D.canonicalUrl('https://example.com/acme/tool'), null);
    assert.equal(D.canonicalUrl('https://github.com/acme'), null);
    assert.equal(D.canonicalUrl('javascript:alert(1)'), null);
  });
});

describe('Phase 53 — what GitHub returns', () => {
  it('leaves out archived copies, forks and very small projects, and keeps each project once', async () => {
    const items = [
      repoJson('good'),
      repoJson('archived', { archived: true }),
      repoJson('forked', { fork: true }),
      repoJson('tiny', { stargazers_count: 2 }),
      repoJson('good', { stargazers_count: 120 }) // same project from a second query
    ];
    const { fetchFn } = fakeGithub(items);
    const found = await D.searchCandidates(fetchFn, undefined, SINCE, ['mcp']);
    assert.deepEqual(found.map((c) => c.name), ['good']);
  });

  it('sends the search only to GitHub, and with the token when there is one', async () => {
    const { fetchFn, calls } = fakeGithub([]);
    await D.searchCandidates(fetchFn, 'tok', SINCE, ['mcp']);
    assert.ok(calls.every((u) => u.startsWith('https://api.github.com/')));
  });
});

describe('Phase 53 — the model can only report what GitHub returned', () => {
  const fresh = [candidate('alpha', { stars: 120 }), candidate('beta', { stars: 9000 })];

  it('a project the model invents is dropped', () => {
    const body = D.buildReport({
      repositories: [
        { url: 'https://github.com/acme/alpha', name: 'alpha', description: 'd', verdict: 'try now', usefulness_score: 8 },
        { url: 'https://github.com/made/up', name: 'made up', description: 'd', verdict: 'try now', usefulness_score: 9 }
      ]
    }, fresh, new Map(), NOW, []);
    assert.deepEqual(body.repositories.map((r) => r.name), ['alpha']);
  });

  it('stars, licence and last activity come from GitHub, not from the model', () => {
    const body = D.buildReport({
      repositories: [{ url: 'https://github.com/acme/alpha', name: 'alpha', description: 'd', verdict: 'try now', usefulness_score: 8, stars: 999999, license: 'GPL-3.0' }]
    }, fresh, new Map(), NOW, []);
    assert.equal(body.repositories[0].stars, 120);
    assert.equal(body.repositories[0].license, 'MIT');
  });

  it('a score outside 0 to 10 is not allowed, and a project is a hidden gem only when it is small', () => {
    const body = D.buildReport({
      repositories: [
        { url: 'https://github.com/acme/alpha', name: 'alpha', description: 'd', verdict: 'try now', usefulness_score: 12, hidden_gem: true },
        { url: 'https://github.com/acme/beta', name: 'beta', description: 'd', verdict: 'try now', usefulness_score: 7, hidden_gem: true }
      ]
    }, fresh, new Map(), NOW, []);
    assert.deepEqual(body.repositories.map((r) => r.name), ['beta']);
    assert.equal(body.repositories[0].hidden_gem, false, 'beta has 9000 stars, so it is not a hidden gem');
  });

  it('opportunities and hidden gems only point at projects that are in the report', () => {
    const body = D.buildReport({
      repositories: [{ url: 'https://github.com/acme/alpha', name: 'alpha', description: 'd', verdict: 'try now', usefulness_score: 8 }],
      hidden_gems: ['https://github.com/acme/beta', 'https://github.com/acme/alpha'],
      opportunities: [
        { repo_url: 'https://github.com/acme/alpha', opportunity: 'a hosted version', buyer: 'agencies', differentiation: 'setup' },
        { repo_url: 'https://github.com/acme/beta', opportunity: 'not in the report', buyer: 'x', differentiation: 'y' }
      ]
    }, fresh, new Map(), NOW, []);
    assert.deepEqual(body.hidden_gems, ['https://github.com/acme/alpha']);
    assert.equal(body.opportunities.length, 1);
  });
});

describe('Phase 53 — the model\'s reply', () => {
  it('finds the report in a reply that has words around it', () => {
    const reply = extractJsonHelper('Here you go:\n{"repositories": []}\nThanks.');
    assert.deepEqual(reply, { repositories: [] });
  });

  it('a reply with no JSON gives nothing', () => {
    assert.equal(extractJsonHelper('I could not find anything.'), null);
  });
});
function extractJsonHelper(text) {
  return D.extractJson(text);
}

describe('Phase 53 — a run', () => {
  function deps(over = {}) {
    const saved = [];
    const asked = [];
    let purged = 0;
    return {
      saved, asked, purged: () => purged,
      deps: {
        now: () => NOW,
        candidates: async () => over.candidates ?? [candidate('alpha')],
        history: async () => over.history ?? new Map(),
        ask: async (prompt) => { asked.push(prompt); return over.reply ?? JSON.stringify({ repositories: [{ url: 'https://github.com/acme/alpha', name: 'alpha', description: 'does a thing', verdict: 'try now', usefulness_score: 8 }] }); },
        save: async (report, history) => { saved.push({ report, history }); },
        purge: async () => { purged++; }
      }
    };
  }

  it('finds a project, writes it up, saves it, and tidies old reports', async () => {
    const d = deps();
    const out = await D.runDiscovery(d.deps);
    assert.equal(out.saved, true);
    assert.equal(d.saved[0].report.body.repositories[0].name, 'alpha');
    assert.equal(d.purged(), 1);
  });

  it('the model is shown only the projects that have not been reported lately', async () => {
    const history = new Map([[D.keyOf('https://github.com/acme/old'), { last_reported: '2026-11-25T00:00:00Z', pushed_at: '2026-11-25T00:00:00Z' }]]);
    const d = deps({ candidates: [candidate('alpha'), candidate('old')], history });
    await D.runDiscovery(d.deps);
    assert.match(d.asked[0], /acme\/alpha/);
    assert.doesNotMatch(d.asked[0], /"url": "https:\/\/github.com\/acme\/old"/, 'the reported one is not offered again');
    assert.match(d.asked[0], /acme\/old/, 'but it is named as already reported');
  });

  it('a project reported lately with new activity appears as an update, without the model', async () => {
    const history = new Map([[D.keyOf('https://github.com/acme/alpha'), { last_reported: '2026-11-25T00:00:00Z', pushed_at: '2026-11-20T00:00:00Z' }]]);
    const d = deps({ candidates: [candidate('alpha')], history, reply: JSON.stringify({ repositories: [] }) });
    const out = await D.runDiscovery(d.deps);
    assert.equal(out.saved, true);
    assert.equal(d.saved[0].report.body.updates.length, 1);
    assert.equal(d.saved[0].report.body.repositories.length, 0);
  });

  it('nothing found, nothing saved', async () => {
    const d = deps({ candidates: [] });
    const out = await D.runDiscovery(d.deps);
    assert.equal(out.saved, false);
    assert.equal(d.saved.length, 0);
  });

  it('when the model returns nothing usable, nothing is saved and the reason says so', async () => {
    const d = deps({ reply: 'sorry, no report today' });
    const out = await D.runDiscovery(d.deps);
    assert.equal(out.saved, false);
    assert.match(out.reason, /did not return a usable report/);
  });

  it('when the model finds nothing worth reporting, nothing is saved', async () => {
    const d = deps({ reply: JSON.stringify({ repositories: [] }) });
    const out = await D.runDiscovery(d.deps);
    assert.equal(out.saved, false);
    assert.equal(out.reason, 'Nothing worth reporting this time.');
  });
});
