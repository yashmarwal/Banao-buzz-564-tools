/**
 * Phase 10 — Production Security & Honesty Gate
 * 1. Markdown link rendering cannot emit javascript:/data: hrefs
 * 2. Email signature HTML escapes user input (no XSS via dangerouslySetInnerHTML)
 * 3. Registry only flags tools as online when they actually call the network
 * 4. No ready tool advertises live rates / fabricated catalog counts
 * 5. Health endpoint reports the ready-tool count and database state, not a hardcoded number
 * 6. Tool-request modal never claims a request was received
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

const { renderMarkdownToHtml } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/text-extended.ts'));
const { generateEmailSignature } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/business.ts'));
const { READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

describe('PHASE 10 — PRODUCTION SECURITY & HONESTY GATE', () => {
  it('1. Markdown never emits executable link schemes', () => {
    for (const payload of [
      '[click](javascript:alert(1))',
      '[click](JaVaScRiPt:alert(1))',
      '[click](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)',
      '[click](vbscript:msgbox(1))'
    ]) {
      const { html } = renderMarkdownToHtml(payload);
      assert.ok(!/javascript:|data:text\/html|vbscript:/i.test(html), `Unsafe href leaked for: ${payload}`);
      assert.ok(!html.includes('<a '), `Unsafe link should render as plain text: ${payload}`);
    }
  });

  it('2. Markdown still renders normal links', () => {
    const { html, linkCount } = renderMarkdownToHtml('[docs](https://example.com/a?b=1)');
    assert.ok(html.includes('href="https://example.com/a?b=1"'), 'Safe https link must be preserved');
    assert.equal(linkCount, 1);
  });

  it('3. Email signature HTML escapes every user field', () => {
    const result = generateEmailSignature({
      fullName: '<img src=x onerror=alert(1)>',
      jobTitle: '<script>alert(2)</script>',
      companyName: '" onmouseover="alert(3)',
      email: 'a@b.com<img src=x onerror=alert(4)>',
      phone: '<svg onload=alert(5)>',
      website: 'javascript:alert(6)'
    });

    assert.ok(!/<img|<script|<svg/i.test(result.htmlSignature), 'Signature must not contain raw HTML tags from inputs');
    assert.ok(!/href="javascript:/i.test(result.htmlSignature), 'Signature must not contain a javascript: URL');
    assert.ok(result.htmlSignature.includes('&lt;img'), 'Input must be HTML-escaped, not dropped silently');
    assert.ok(result.htmlSignature.includes('&quot; onmouseover='), 'Attribute-breaking quotes must be escaped');
  });

  it('4. Only tools that really use the network are flagged online', () => {
    const onlineSlugs = READY_TOOLS.filter((t) => t.isOnline).map((t) => t.slug).sort();
    // YouTube thumbnails are loaded directly from img.youtube.com by the browser.
    assert.deepEqual(onlineSlugs, ['youtube-thumbnail-downloader']);
  });

  it('5. No ready tool advertises live rates or an inflated count', () => {
    for (const tool of READY_TOOLS) {
      const copy = `${tool.title} ${tool.description || ''}`;
      assert.ok(!/live\s+\d+\+?|170\+\s*currenc/i.test(copy), `Fabricated live claim on "${tool.slug}"`);
      assert.ok(!/\b(560|584|600|700)\+?\s+(free\s+)?(tools|utilities)\b/i.test(copy), `Inflated count on "${tool.slug}"`);
    }

    const currency = READY_TOOLS.find((t) => t.slug === 'live-170-currency-converter');
    assert.ok(currency, 'Currency converter must remain available');
    // It now really does fetch today's rates (own /api/rates route), and says so only because that is true; offline it
    // says it is using saved reference rates.
    assert.match(currency.description || '', /today.s exchange rate/i);
    assert.match(currency.description || '', /saved reference rates/i);
    assert.ok(fs.existsSync(path.resolve(rootDir, 'apps/web/app/api/rates/route.ts')), 'the rates route must exist');
    const engine = fs.readFileSync(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/games-words.ts'), 'utf8');
    assert.ok(engine.includes("fetch('/api/rates'"), 'the converter must really fetch the rates');
    assert.ok(/saved reference rates/i.test(engine), 'offline results must be labelled as reference rates');
    assert.equal(currency.isOnline, false);
  });

  it('6. Health endpoint reports real state, not a hardcoded count', () => {
    const source = fs.readFileSync(path.resolve(rootDir, 'apps/web/app/api/health/route.ts'), 'utf8');
    assert.ok(source.includes('TOTAL_READY_TOOLS_COUNT'), 'Health must use the ready-tool count');
    assert.ok(!/\|\|\s*584/.test(source), 'Health must not fall back to a hardcoded 584');
    assert.ok(source.includes('isSupabaseConfigured'), 'Health must report database configuration state');
  });

  it('8. Image compressor never fabricates byte savings without a real image', async () => {
    const { runToolEngine } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
    jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

    for (const inputs of [{ quality: 75, format: 'image/webp' }, { quality: 75, format: 'image/webp', file: '' }]) {
      const res = await runToolEngine('image-compressor', inputs);
      assert.equal(res.success, true);
      assert.equal(res.resultView.headline, 'Upload an image to compress it');
      assert.ok(!/NaN|KB →/.test(JSON.stringify(res.resultView)), 'Must not invent sizes without an upload');
    }
  });

  it('7. Tool request modal never claims a request was received', () => {
    const source = fs.readFileSync(path.resolve(rootDir, 'apps/web/components/RequestToolModal.tsx'), 'utf8');
    assert.ok(!/We received your request/i.test(source), 'Must not claim server receipt for a local-only save');
    assert.ok(source.includes('Saved on this device'), 'Must state that the request stays local');
    assert.ok(source.includes('mailto:${FEEDBACK_EMAIL}'), 'Must provide a way to actually send the request');
    const feedback = fs.readFileSync(path.resolve(rootDir, 'apps/web/lib/feedback.ts'), 'utf8');
    assert.ok(feedback.includes("FEEDBACK_EMAIL = 'connect@phaseline.in'"), 'The request goes to the real contact address');
  });
});
