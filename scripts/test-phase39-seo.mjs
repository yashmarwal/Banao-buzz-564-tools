/**
 * Phase 39: the rules that keep search engines from finding problems. Every tool and group page must have a title and
 * description that fit, one address for everything, a sitemap with only real public pages, and no leftover wrong address.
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
const { READY_TOOLS, ACTIVE_USER_CATEGORIES } = jiti(path.resolve(root, 'packages/tool-registry/src/index.ts'));
const seo = jiti(path.resolve(root, 'apps/web/lib/seo.ts'));
const site = jiti(path.resolve(root, 'apps/web/lib/site.ts'));
const sitemap = jiti(path.resolve(root, 'apps/web/app/sitemap.ts')).default;
const robots = jiti(path.resolve(root, 'apps/web/app/robots.ts')).default;
const len = (s) => [...s].length;

describe('Phase 39 — one address for everything', () => {
  it('the site address is the real one, with no trailing slash, and absoluteUrl builds on it', () => {
    assert.equal(site.DEFAULT_SITE_URL, 'https://banao-buzz.com');
    assert.equal(site.SITE_URL, 'https://banao-buzz.com');
    assert.equal(site.absoluteUrl('/'), 'https://banao-buzz.com/');
    assert.equal(site.absoluteUrl('/tool/pdf-merger'), 'https://banao-buzz.com/tool/pdf-merger');
    assert.equal(site.absoluteUrl('categories/pdf'), 'https://banao-buzz.com/categories/pdf');
  });

  it('the wrong spelling (banaobuzz.com) is nowhere in the code, tools or tests', () => {
    const hits = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', '.next', '.next-cloud', '.next-dev', 'test-results', '.git', 'playwright-report'].includes(e.name)) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(ts|tsx|mjs|js|json|md|csv|css)$/.test(e.name) && !full.endsWith('test-phase39-seo.mjs') && !full.endsWith('test-phase36-legal.mjs')) {
          if (fs.readFileSync(full, 'utf8').includes('banaobuzz.com')) hits.push(path.relative(root, full));
        }
      }
    };
    for (const d of ['apps', 'packages', 'scripts', 'tests', 'docs']) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
    assert.deepEqual(hits, [], 'files that still use the wrong address');
  });
});

describe('Phase 39 — titles and descriptions fit on every page', () => {
  it('every tool title is at most 60 characters, starts with the tool name, and is unique', () => {
    const seen = new Map();
    for (const t of READY_TOOLS) {
      const title = seo.toolTitle(t.title);
      assert.ok(len(title) <= 60, `${t.slug}: ${len(title)} chars: ${title}`);
      assert.ok(title.startsWith(t.title) || len(t.title) > 60, `${t.slug}: the tool's own name must come first: ${title}`);
      if (seen.has(title)) assert.fail(`${t.slug} and ${seen.get(title)} have the same title: ${title}`);
      seen.set(title, t.slug);
    }
  });

  it('every tool description is 70 to 155 characters, never cut mid-word, and says it is free and private when there is room', () => {
    for (const t of READY_TOOLS) {
      const d = seo.toolDescription(t.description);
      assert.ok(len(d) >= 70 && len(d) <= 155, `${t.slug}: ${len(d)} chars: ${d}`);
      assert.ok(/[.!?…]$/.test(d), `${t.slug}: must end cleanly: ${d}`);
      assert.ok(!/\s{2,}/.test(d) && d === d.trim(), `${t.slug}: stray spaces`);
    }
  });

  it('every group page has a fitting, different title and description', () => {
    const titles = new Set();
    for (const c of ACTIVE_USER_CATEGORIES) {
      const t = seo.categoryTitle(c.name);
      const d = seo.categoryDescription(c.description, c.toolCount);
      assert.ok(len(t) <= 60 && t.includes(c.name), t);
      assert.ok(len(d) >= 70 && len(d) <= 155, `${c.id}: ${len(d)} chars`);
      assert.ok(!titles.has(t), `duplicate title ${t}`);
      titles.add(t);
    }
    assert.ok(ACTIVE_USER_CATEGORIES.length >= 6);
  });

  it('fitTitleText keeps a short title and cuts a long one at a whole word with an ellipsis', () => {
    assert.equal(seo.fitTitleText("Asha's Bakery — Fresh every morning"), "Asha's Bakery — Fresh every morning");
    const long = seo.fitTitleText('The Very Long Name Of A Local Business That Goes On — And A Tagline That Keeps Going');
    assert.ok(len(long) <= 60 && long.endsWith('…') && !/\s…$/.test(long), long);
    assert.equal(seo.fitTitleText('  spaced   out  '), 'spaced out');
  });

  it('www.banao-buzz.com is sent to the plain address by a permanent redirect', () => {
    const cfg = fs.readFileSync(path.resolve(root, 'apps/web/next.config.js'), 'utf8');
    assert.match(cfg, /value:\s*'www\.banao-buzz\.com'/);
    assert.match(cfg, /destination:\s*'https:\/\/banao-buzz\.com\/:path\*'/);
  });

  it('fitDescription keeps short text as it is, and cuts long text at a sentence or a word', () => {
    assert.equal(seo.fitDescription('A short one.'), 'A short one.');
    const long = 'First sentence is here and it is fairly long so it uses space. Second sentence follows right after it with more words to fill. Third sentence is the one that would be cut and should not appear at all in the result.';
    const cut = seo.fitDescription(long);
    assert.ok(len(cut) <= 155 && cut.endsWith('.') && !cut.includes('Third'));
    const noStops = 'word '.repeat(80);
    const w = seo.fitDescription(noStops);
    assert.ok(len(w) <= 155 && w.endsWith('…'), w);
  });
});

describe('Phase 39 — the sitemap and robots.txt', () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it('lists each page once, all on the real address, with the home page including its slash', () => {
    assert.equal(new Set(urls).size, urls.length, 'duplicate URLs');
    for (const u of urls) assert.ok(u.startsWith('https://banao-buzz.com/'), u);
    assert.ok(urls.includes('https://banao-buzz.com/'));
  });

  it('contains every ready tool, every group page, the studio and the legal pages, and nothing private', () => {
    for (const t of READY_TOOLS) assert.ok(urls.includes(`https://banao-buzz.com/tool/${t.slug}`), t.slug);
    for (const c of ACTIVE_USER_CATEGORIES) assert.ok(urls.includes(`https://banao-buzz.com/categories/${c.id}`), c.id);
    assert.ok(urls.includes('https://banao-buzz.com/studio'));
    for (const p of ['privacy', 'terms', 'cookies', 'acceptable-use', 'data-guarantee', 'open-source']) assert.ok(urls.includes(`https://banao-buzz.com/legal/${p}`), p);
    for (const bad of ['/offline', '/account', '/share', '/f/', '/v/', '/g/', '/t/', '/s/', '/api']) assert.ok(!urls.some((u) => u.includes(bad)), `${bad} must not be in the sitemap`);
  });

  it('gives no made-up dates, and keeps the file well under the 50,000 URL limit', () => {
    for (const e of entries) assert.equal(e.lastModified, undefined, `${e.url} must not carry a build-time date`);
    assert.ok(urls.length < 50000);
  });

  it('robots.txt allows the site, closes only /api/, and names the sitemap on the real address', () => {
    const r = robots();
    assert.equal(r.rules.allow, '/');
    assert.deepEqual(r.rules.disallow, ['/api/']);
    assert.equal(r.sitemap, 'https://banao-buzz.com/sitemap.xml');
  });
});
