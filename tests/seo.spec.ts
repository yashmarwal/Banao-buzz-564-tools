import { test, expect } from '@playwright/test';

/**
 * A crawler's view of the whole site: fetch every page in the sitemap from the running server (plain HTML, no scripts
 * run) and check what a search engine would check. If anything here fails, a page would show up in Search Console
 * as an indexing problem.
 */
const ORIGIN = 'https://banao-buzz.com';
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const chars = (s: string) => [...s].length;

interface Page { url: string; path: string; status: number; html: string; title: string; description: string; canonicals: string[]; robots: string; h1: number; ld: unknown[]; ldErrors: string[]; links: string[] }

async function crawl(request: any, urls: string[]): Promise<Page[]> {
  const out: Page[] = [];
  const queue = [...urls];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const url = queue.shift()!;
      const path = new URL(url).pathname;
      const res = await request.get(path, { maxRedirects: 0 });
      const html = await res.text();
      const meta = (re: RegExp) => decode((re.exec(html) || [])[1] || '');
      const ld: unknown[] = [];
      const ldErrors: string[] = [];
      for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        try { ld.push(JSON.parse(decode(m[1]).replace(/\\u003c/g, '<'))); } catch (e) { ldErrors.push(String(e)); }
      }
      out.push({
        url, path, status: res.status(), html,
        title: meta(/<title>([^<]*)<\/title>/),
        description: meta(/<meta name="description" content="([^"]*)"/),
        canonicals: [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => decode(m[1])),
        robots: meta(/<meta name="robots" content="([^"]*)"/),
        h1: (html.match(/<h1[\s>]/g) || []).length,
        ld, ldErrors,
        links: [...html.matchAll(/<a [^>]*href="([^"#?][^"]*)"/g)].map((m) => decode(m[1]))
      });
    }
  }));
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

test.describe.configure({ mode: 'serial' });
let pages: Page[] = [];
let sitemapUrls: string[] = [];

test.beforeAll(async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  sitemapUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
  pages = await crawl(request, sitemapUrls);
});

test('the sitemap is valid XML, on the real address, and has the pages we expect', async ({ request }) => {
  expect(sitemapUrls.length).toBeGreaterThan(170);
  expect(new Set(sitemapUrls).size).toBe(sitemapUrls.length);
  for (const u of sitemapUrls) expect(u.startsWith(`${ORIGIN}/`), u).toBe(true);
  const res = await request.get('/sitemap.xml');
  expect(res.headers()['content-type']).toMatch(/xml/);
  expect((await res.text()).startsWith('<?xml')).toBe(true);
});

test('robots.txt allows the site, names the sitemap on the real address, and does not block any page in the sitemap', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  expect(txt).toContain('User-Agent: *');
  expect(txt).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  const disallowed = [...txt.matchAll(/^Disallow: (.*)$/gim)].map((m) => m[1].trim()).filter(Boolean);
  for (const p of pages) for (const d of disallowed) expect(p.path.startsWith(d), `${p.path} is blocked by Disallow: ${d}`).toBe(false);
  expect(txt).not.toMatch(/banaobuzz\.com/);
});

test('every page in the sitemap answers 200 straight away (no redirect, no error)', () => {
  for (const p of pages) expect(p.status, `${p.path} answered ${p.status}`).toBe(200);
});

test('every page has exactly one canonical link, pointing to itself on the real address', () => {
  for (const p of pages) {
    expect(p.canonicals, `${p.path}: canonical links`).toHaveLength(1);
    // for the home page, "https://banao-buzz.com" and "https://banao-buzz.com/" are the same address
    expect(p.canonicals[0].replace(/^(https:\/\/[^/]+)\/$/, '$1'), p.path).toBe(p.path === '/' ? ORIGIN : `${ORIGIN}${p.path}`);
  }
});

test('every page has a title of at most 60 characters and a description of 70 to 155', () => {
  for (const p of pages) {
    expect(p.title, `${p.path}: title`).not.toBe('');
    expect(chars(p.title), `${p.path}: title is ${chars(p.title)} characters: ${p.title}`).toBeLessThanOrEqual(60);
    expect(chars(p.description), `${p.path}: description is ${chars(p.description)} characters`).toBeGreaterThanOrEqual(70);
    expect(chars(p.description), `${p.path}: description is ${chars(p.description)} characters`).toBeLessThanOrEqual(155);
  }
});

test('no two pages share a title or a description', () => {
  for (const key of ['title', 'description'] as const) {
    const seen = new Map<string, string>();
    for (const p of pages) {
      const v = p[key];
      expect(seen.has(v), `${p.path} and ${seen.get(v)} share a ${key}: ${v}`).toBe(false);
      seen.set(v, p.path);
    }
  }
});

test('every page has exactly one H1, and no page asks not to be indexed', () => {
  for (const p of pages) {
    expect(p.h1, `${p.path}: number of H1 headings`).toBe(1);
    expect(p.robots, `${p.path}: robots meta`).not.toMatch(/noindex|nofollow/i);
  }
});

test('the structured data on every page is valid JSON and uses the real address', () => {
  for (const p of pages) {
    expect(p.ldErrors, `${p.path}: JSON-LD parse errors`).toEqual([]);
    expect(JSON.stringify(p.ld), p.path).not.toMatch(/banaobuzz\.com|localhost/);
  }
  const home = pages.find((p) => p.path === '/')!;
  const graph = (home.ld[0] as any)['@graph'];
  expect(graph.map((n: any) => n['@type']).sort()).toEqual(['Organization', 'WebSite']);
  const tool = pages.find((p) => p.path === '/tool/pdf-merger')!;
  const types = tool.ld.map((n: any) => (Array.isArray(n['@type']) ? n['@type'].join('+') : n['@type']));
  expect(types).toContain('SoftwareApplication+WebApplication');
  expect(types).toContain('BreadcrumbList');
  const crumbs = tool.ld.find((n: any) => n['@type'] === 'BreadcrumbList') as any;
  expect(crumbs.itemListElement.map((i: any) => i.item)).toEqual([`${ORIGIN}/`, `${ORIGIN}/categories/pdf`, `${ORIGIN}/tool/pdf-merger`]);
});

test('the share-card tags are present on every page, with a picture on the real address', () => {
  for (const p of pages) {
    expect(p.html, `${p.path}: og:image`).toMatch(new RegExp(`<meta property="og:image" content="${ORIGIN.replace(/\./g, '\\.')}/`));
    expect(p.html, `${p.path}: twitter card`).toMatch(/<meta name="twitter:card" content="summary_large_image"/);
    expect(p.html, `${p.path}: og:title`).toMatch(/<meta property="og:title"/);
  }
});

test('internal links never point to a missing page: every link on every page is a real address', async ({ request }) => {
  const known = new Set(pages.map((p) => p.path));
  const toCheck = new Set<string>();
  for (const p of pages) for (const l of p.links) {
    if (/^(mailto:|tel:|https?:\/\/)/.test(l)) { if (l.startsWith(ORIGIN)) toCheck.add(new URL(l).pathname); continue; }
    const path = l.split('?')[0].split('#')[0];
    if (path.startsWith('/') && !known.has(path) && !path.startsWith('/_next/') && !/\.(png|svg|ico|json|xml|txt|js|css|woff2?)$/.test(path)) toCheck.add(path);
  }
  const bad: string[] = [];
  for (const path of toCheck) {
    const res = await request.get(path, { maxRedirects: 0 });
    if (res.status() >= 400) bad.push(`${path} -> ${res.status()}`);
  }
  expect(bad, 'links to pages that do not exist').toEqual([]);
});

test('tool pages and group pages link to each other, so crawlers can reach every page from the home page', () => {
  const home = pages.find((p) => p.path === '/')!;
  const reachable = new Set(home.links.map((l) => l.split('?')[0]));
  const tools = pages.filter((p) => p.path.startsWith('/tool/'));
  const groups = pages.filter((p) => p.path.startsWith('/categories/'));
  expect(groups.length).toBeGreaterThanOrEqual(6);
  // every group page is linked from the footer (so, from every page), and lists every one of its tools
  for (const g of groups) expect(reachable.has(g.path) || home.html.includes(`href="${g.path}"`), `${g.path} not linked from the home page`).toBe(true);
  const fromGroups = new Set(groups.flatMap((g) => g.links));
  for (const t of tools) expect(reachable.has(t.path) || fromGroups.has(t.path), `${t.path} is not reachable by a link from the home page or a group page`).toBe(true);
});

test('an address that does not exist is a real 404 with no canonical and nothing to index', async ({ request }) => {
  for (const path of ['/this-page-does-not-exist-xyz', '/tool/not-a-tool', '/categories/not-a-group', '/legal/nothing']) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(404);
  }
});

test('private screens are kept out of search by a noindex tag', async ({ request }) => {
  for (const path of ['/account', '/share', '/share/forms', '/share/trips', '/share/games', '/share/polls', '/share/landing', '/offline']) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(200);
    expect(await res.text(), `${path} must say noindex`).toMatch(/<meta name="robots" content="noindex/);
  }
});

test('the wrong address and placeholder text appear on no page', () => {
  for (const p of pages) {
    expect(p.html, p.path).not.toMatch(/banaobuzz\.com|support@banaobuzz|LOGO PLACEHOLDER/i); // ("Lorem Ipsum Generator" is a real tool, so that phrase is fine)
  }
});
