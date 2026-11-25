import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/**
 * The sanitizer that makes tool-made HTML and SVG safe to show. It is loaded into a real browser page and attacked with
 * the usual tricks: if any of them ran, or reached out to the internet, or survived, the test fails.
 */
const source = fs.readFileSync(path.resolve(__dirname, '../apps/web/lib/safeHtml.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;

async function load(page: Page) {
  await page.setContent('<!doctype html><body><div id="out"></div></body>');
  await page.evaluate(`window.__safe = (function(){ const exports = {}; ${js}; return exports; })();`);
}
const html = (page: Page, input: string) => page.evaluate((i) => (window as any).__safe.safeHtml(i) as string, input);
const svg = (page: Page, input: string) => page.evaluate((i) => (window as any).__safe.safeSvg(i) as string, input);

/** Put the cleaned result on a real page and see whether anything ran or loaded. */
async function render(page: Page, cleaned: string) {
  await page.evaluate((h) => { (window as any).__pwned = 0; document.getElementById('out')!.innerHTML = h; }, cleaned);
  await page.waitForTimeout(150);
  return page.evaluate(() => ({ pwned: (window as any).__pwned, scripts: document.querySelectorAll('#out script, #out iframe, #out object, #out embed, #out form, #out link, #out style').length, js: [...document.querySelectorAll('#out *')].flatMap((e) => [...e.attributes].filter((a) => /^on/i.test(a.name) || /javascript:/i.test(a.value)).map((a) => a.name)) }));
}

const ATTACKS = [
  '<script>window.__pwned=1</script>',
  '<img src=x onerror="window.__pwned=1">',
  '<svg onload="window.__pwned=1"></svg>',
  '<svg><script>window.__pwned=1</script></svg>',
  '<a href="javascript:window.__pwned=1">x</a>',
  '<a href=" jav&#x09;ascript:window.__pwned=1">x</a>',
  '<a href="JaVaScRiPt:window.__pwned=1">x</a>',
  '<a href="data:text/html,<script>window.__pwned=1</script>">x</a>',
  '<iframe src="javascript:window.__pwned=1"></iframe>',
  '<iframe srcdoc="<script>parent.__pwned=1</script>"></iframe>',
  '<object data="data:text/html,<script>window.__pwned=1</script>"></object>',
  '<embed src="javascript:window.__pwned=1">',
  '<form action="javascript:window.__pwned=1"><input type=submit id=s></form>',
  '<button onclick="window.__pwned=1">x</button>',
  '<div style="background:url(javascript:window.__pwned=1)">x</div>',
  '<div style="width:expression(window.__pwned=1)">x</div>',
  '<math><mi xlink:href="javascript:window.__pwned=1">x</mi></math>',
  '<details open ontoggle="window.__pwned=1">x</details>',
  '<body onload="window.__pwned=1">',
  '<img src="https://tracker.example/pixel.gif">x',
  '<link rel=stylesheet href="https://tracker.example/x.css">',
  '<style>@import "https://tracker.example/x.css";</style>',
  '<base href="https://evil.example/">',
  '<meta http-equiv="refresh" content="0;url=https://evil.example">',
  '<template><script>window.__pwned=1</script></template>',
  '<noscript><p title="</noscript><img src=x onerror=window.__pwned=1>"></noscript>',
  '<table background="javascript:window.__pwned=1"><tr><td>x</td></tr></table>'
];

test.describe('safeHtml', () => {
  test('nothing in the usual attack list runs, loads from outside, or survives', async ({ page }) => {
    await load(page);
    for (const attack of ATTACKS) {
      const cleaned = await html(page, attack);
      const result = await render(page, cleaned);
      expect(result.pwned, `ran: ${attack}`).toBe(0);
      expect(result.scripts, `kept a dangerous tag: ${attack} -> ${cleaned}`).toBe(0);
      expect(result.js, `kept a handler or javascript: link: ${attack} -> ${cleaned}`).toEqual([]);
      expect(cleaned, `reached outside: ${attack}`).not.toMatch(/tracker\.example|evil\.example/);
    }
  });

  test('ordinary Markdown-style HTML and a table-and-link signature come through intact', async ({ page }) => {
    await load(page);
    const good = '<h1>Title</h1><p>Some <strong>bold</strong>, <em>italic</em> and <code>code</code>.</p><ul><li>one</li><li>two</li></ul><blockquote>quote</blockquote><pre><code>a &lt; b</code></pre>' +
      '<table style="border-collapse:collapse"><tr><td style="padding:4px;color:#333">Asha</td><td><a href="https://example.com/a?b=1&amp;c=2">site</a> <a href="mailto:asha@example.com">mail</a></td></tr></table>' +
      '<img alt="logo" src="data:image/png;base64,iVBORw0KGgo=" width="40">';
    const cleaned = await html(page, good);
    for (const piece of ['<h1>Title</h1>', '<strong>bold</strong>', '<em>italic</em>', '<code>code</code>', '<li>one</li>', '<blockquote>quote</blockquote>', 'a &lt; b', 'border-collapse:collapse', 'color:#333', 'href="https://example.com/a?b=1&amp;c=2"', 'href="mailto:asha@example.com"', 'alt="logo"', 'width="40"']) {
      expect(cleaned, piece).toContain(piece);
    }
    expect(cleaned).toContain('rel="noopener noreferrer nofollow"'); // links never hand the page to what they open
    expect(cleaned).toContain('src="data:image/png;base64,iVBORw0KGgo="'); // a picture that travels inside the text is fine
  });

  test('empty, huge and broken input do not crash it', async ({ page }) => {
    await load(page);
    expect(await html(page, '')).toBe('');
    expect(await html(page, '<div><p>unclosed <b>tags')).toContain('unclosed');
    const big = '<p>x</p>'.repeat(20000);
    const out = await html(page, big);
    expect(out.length).toBeGreaterThan(100000);
    expect(await html(page, '<<<>>> &&& </p></div>')).toBeTruthy();
  });
});

test.describe('safeSvg', () => {
  test('a normal QR-style drawing keeps its shapes, and scripts, handlers and outside references go', async ({ page }) => {
    await load(page);
    const qr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" width="200" height="200"><rect width="21" height="21" fill="#fff"/><path d="M1 1h7v7H1z" fill="#000"/><circle cx="10" cy="10" r="2" fill="#5B3DF5"/></svg>';
    const cleaned = await svg(page, qr);
    for (const piece of ['<rect', '<path', '<circle', 'viewBox="0 0 21 21"', 'fill="#5B3DF5"']) expect(cleaned, piece).toContain(piece);
  });

  test('SVG tricks are removed', async ({ page }) => {
    await load(page);
    const attacks = [
      '<svg xmlns="http://www.w3.org/2000/svg" onload="window.__pwned=1"><rect width="5" height="5"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><script>window.__pwned=1</script><rect width="5" height="5"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="5" height="5" onclick="window.__pwned=1"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><a xlink:href="javascript:window.__pwned=1"><rect width="5" height="5"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml" onload="window.__pwned=1"/></foreignObject></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="https://evil.example/x.svg#a"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="https://tracker.example/p.png" width="5" height="5"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="5" height="5" fill="url(https://evil.example/f.svg#x)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><animate attributeName="href" values="javascript:window.__pwned=1"/><set attributeName="onload" to="window.__pwned=1"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import "https://evil.example/x.css";</style></svg>'
    ];
    for (const attack of attacks) {
      const cleaned = await svg(page, attack);
      const result = await render(page, cleaned);
      expect(result.pwned, `ran: ${attack}`).toBe(0);
      expect(cleaned, `kept something unsafe: ${attack} -> ${cleaned}`).not.toMatch(/<script|onload|onclick|javascript:|evil\.example|tracker\.example|foreignObject|<use|<image|<animate|<set|<style/i);
    }
  });

  test('something that is not SVG, or is broken, gives nothing', async ({ page }) => {
    await load(page);
    expect(await svg(page, '<html><script>1</script></html>')).toBe('');
    expect(await svg(page, '<svg><rect')).toBe('');
    expect(await svg(page, '')).toBe('');
  });
});
