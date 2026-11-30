/**
 * Phase 56: the daily report recommends at most five repositories, and each one can be drawn as a card and saved as a
 * JPG. The layout rules (text that fits, the facts shown, the file name) are pure, so they are tested here; the drawing
 * itself is checked in a browser.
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
const C = jiti(path.resolve(rootDir, 'apps/web/lib/discovery/card.ts'));

const NOW = new Date('2026-12-01T12:00:00Z');

const candidate = (name, over = {}) => ({
  url: `https://github.com/acme/${name}`, name, owner: 'acme', description: `${name} does a thing`, stars: 120, forks: 9,
  license: 'MIT', pushed_at: '2026-12-01T10:00:00Z', created_at: '2026-11-20T00:00:00Z', topics: [], homepage: null, ...over
});

describe('Phase 56 — at most five repositories a day', () => {
  it('the report keeps the five best (by score, then stars) and drops the rest', () => {
    const fresh = Array.from({ length: 8 }, (_, i) => candidate(`tool${i}`, { stars: 100 + i }));
    const reply = {
      repositories: fresh.map((c, i) => ({
        url: c.url, name: c.name, description: 'd', verdict: 'try now', usefulness_score: i + 1, industry: 'Video editing'
      }))
    };
    const body = D.buildReport(reply, fresh, new Map(), NOW, []);
    assert.equal(body.repositories.length, 5);
    assert.deepEqual(body.repositories.map((r) => r.usefulness_score), [8, 7, 6, 5, 4]);
    assert.equal(body.summary.recommended, 5);
    assert.equal(D.MAX_RECOMMENDED, 5);
  });

  it('the hidden gems and opportunities only point at the five that are kept', () => {
    const fresh = Array.from({ length: 6 }, (_, i) => candidate(`tool${i}`, { stars: 100 + i }));
    const reply = {
      repositories: fresh.map((c, i) => ({ url: c.url, name: c.name, description: 'd', verdict: 'try now', usefulness_score: i + 1 })),
      hidden_gems: ['https://github.com/acme/tool0'],
      opportunities: [{ repo_url: 'https://github.com/acme/tool0', opportunity: 'x' }]
    };
    const body = D.buildReport(reply, fresh, new Map(), NOW, []);
    assert.deepEqual(body.hidden_gems, []);
    assert.deepEqual(body.opportunities, []);
  });

  it('the prompt asks the model for at most five', () => {
    const prompt = D.buildPrompt([candidate('x')], [], NOW);
    assert.match(prompt, /at most five/i);
  });
});

describe('Phase 56 — the card text fits its box', () => {
  const measure = (s) => s.length * 10; // ten pixels a character, so the numbers are easy to check

  it('wraps words onto lines that fit, and loses no word', () => {
    const text = 'one two three four five six seven eight nine ten';
    const lines = C.wrapText(text, 100, measure);
    for (const line of lines) assert.ok(measure(line) <= 100, `"${line}" fits`);
    assert.equal(lines.join(' '), text);
  });

  it('a word too long for a line is broken, not run off the card', () => {
    const lines = C.wrapText('https://github.com/a-very-long-owner-name/a-very-long-repository-name', 100, measure);
    for (const line of lines) assert.ok(measure(line) <= 100, `"${line}" fits`);
    assert.equal(lines.join(''), 'https://github.com/a-very-long-owner-name/a-very-long-repository-name');
  });

  it('when the text is cut to fewer lines, the last line ends with an ellipsis and still fits', () => {
    const lines = C.wrapText('one two three four five six seven eight nine ten eleven twelve', 100, measure, 2);
    assert.equal(lines.length, 2);
    assert.ok(lines[1].endsWith('…'));
    assert.ok(measure(lines[1]) <= 100);
  });
});

describe('Phase 56 — what the card shows and what it is called', () => {
  const entry = {
    name: 'Acme Tool', url: 'https://github.com/acme/tool', industry: 'Video editing', category: 'Editor', description: 'd',
    stars: 1234, forks: 56, license: null, last_updated: '2026-11-30T10:00:00Z', pricing: 'free', self_hosting: 'supported',
    key_features: ['a', 'b'], verdict: 'try now', usefulness_score: 8, hidden_gem: false
  };

  it('shows stars, forks, licence, pricing, self-hosting and the last update, with "not stated" where GitHub has no licence', () => {
    const facts = C.factsFor(entry);
    const get = (label) => facts.find((f) => f.label === label)?.value;
    assert.equal(get('Stars'), '1,234');
    assert.equal(get('Forks'), '56');
    assert.equal(get('License'), 'not stated on GitHub');
    assert.equal(get('Pricing'), 'free');
    assert.equal(get('Self-hosting'), 'supported');
    assert.equal(get('Last updated'), '2026-11-30');
  });

  it('the file is named after the project, lower case and safe for any system', () => {
    assert.equal(C.cardFileName('Acme Tool!'), 'banao-buzz-acme-tool.jpg');
    assert.equal(C.cardFileName('  ../weird//name  '), 'banao-buzz-weird-name.jpg');
    assert.equal(C.cardFileName(''), 'banao-buzz-project.jpg');
  });

  it('the card is a portrait size that reads well on a phone', () => {
    assert.equal(C.CARD_WIDTH, 1080);
    assert.equal(C.CARD_HEIGHT, 1350);
  });
});
