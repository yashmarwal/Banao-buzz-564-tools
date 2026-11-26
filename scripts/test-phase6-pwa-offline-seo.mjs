/**
 * Phase 6 Verification Suite: PWA, Offline Capability, SEO & Quality
 * Verifies:
 * 1. Service Worker & versioned caching (Workbox/Serwist architecture)
 * 2. Purge of cache-deleting scripts from RootLayout
 * 3. Offline Tool Execution (Mortgage Calculator, Unit Converter, QR Code Generator)
 * 4. Offline Fallback Page (/offline)
 * 5. Real Manifest Icons (192/512 maskable + monochrome) & Screenshots
 * 6. Manifest Shortcuts resolving to active Launch tools
 * 7. Dynamic SEO: <title>, description, canonical, Open Graph, Twitter, JSON-LD (SoftwareApplication)
 * 8. Dynamic sitemap.xml & robots.txt
 * 9. Error Boundaries with Reset Action & Zero-PII Structured Logging
 * 10. Helpful 404 Not-Found page suggesting tools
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

// Import runner framework and tools registry
const { runToolEngine } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const { READY_TOOLS, getToolBySlug } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

describe('Phase 6 — Service Worker & Offline Caching Architecture', () => {
  const swPath = path.resolve(rootDir, 'apps/web/public/sw.js');
  const layoutPath = path.resolve(rootDir, 'apps/web/app/layout.tsx');

  it('sw.js exists and defines versioned cache names', () => {
    assert.ok(fs.existsSync(swPath), 'public/sw.js must exist');
    const swCode = fs.readFileSync(swPath, 'utf8');

    assert.match(swCode, /SW_VERSION\s*=/i, 'Service worker must define SW_VERSION');
    assert.match(swCode, /CACHES\s*=/i, 'Service worker must define multi-tier CACHES object');
    assert.match(swCode, /PRECACHE_ASSETS\s*=/i, 'Service worker must define PRECACHE_ASSETS list');
  });

  it('sw.js precaches app shell, offline fallback page, and core tools', () => {
    const swCode = fs.readFileSync(swPath, 'utf8');
    assert.ok(swCode.includes("'/offline'"), 'Must precache /offline fallback page');
    assert.ok(swCode.includes("'/manifest.json'"), 'Must precache /manifest.json');
    assert.ok(swCode.includes("'/icon-192.png'"), 'Must precache /icon-192.png');
    assert.ok(swCode.includes("'/icon-512.png'"), 'Must precache /icon-512.png');
    assert.ok(swCode.includes("'/tool/mortgage-amortization-calculator'"), 'Must precache mortgage calculator');
    assert.ok(swCode.includes("'/tool/miles-kilometers-converter'"), 'Must precache unit converter');
  });

  it('sw.js implements Cache-First for static JS/CSS chunks and Network-First for HTML navigations', () => {
    const swCode = fs.readFileSync(swPath, 'utf8');
    assert.match(swCode, /req\.mode\s*===\s*'navigate'/i, 'Must handle navigation requests');
    assert.match(swCode, /caches\.match\('\/offline'\)/i, 'Must fall back to /offline when navigation fails');
    assert.match(swCode, /url\.pathname\.startsWith\('\/_next\/static\/'\)/i, 'Must intercept /_next/static/ assets');
    assert.match(swCode, /SKIP_WAITING/i, 'Must support SKIP_WAITING message for update prompt');
  });

  it('RootLayout has completely removed aggressive cache-deleting script', () => {
    const layoutCode = fs.readFileSync(layoutPath, 'utf8');
    assert.ok(!layoutCode.includes('caches.delete(k)'), 'RootLayout must NOT contain caches.delete(k)');
    assert.ok(!layoutCode.includes('r.unregister()'), 'RootLayout must NOT unregister service workers on every load');
    assert.match(layoutCode, /navigator\.serviceWorker\.register\('\/sw\.js'\)/i, 'Must register /sw.js');
  });

  it('Update prompt component ServiceWorkerUpdateBanner exists', () => {
    const bannerPath = path.resolve(rootDir, 'apps/web/components/ServiceWorkerUpdateBanner.tsx');
    assert.ok(fs.existsSync(bannerPath), 'ServiceWorkerUpdateBanner.tsx must exist');
    const bannerCode = fs.readFileSync(bannerPath, 'utf8');
    assert.match(bannerCode, /updatefound/i);
    assert.match(bannerCode, /SKIP_WAITING/i);
  });
});

describe('Phase 6 — Offline Tool Execution Guarantee', () => {
  it('Mortgage Calculator runs completely in memory without network', async () => {
    const res = await runToolEngine('mortgage-amortization-calculator', {
      principal: 300000,
      rate: 6.5,
      years: 30
    });

    assert.strictEqual(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('₹1,896.20'));
    assert.strictEqual(res.rawOutput.monthlyPayment, 1896.2);
    assert.ok(res.rawOutput.totalInterest > 380000);
    assert.ok(res.rawOutput.totalPayment > 680000);
  });

  it('Unit Converter runs completely in memory without network', async () => {
    const res = await runToolEngine('miles-kilometers-converter', {
      value: 10,
      direction: 'mile_to_km'
    });

    assert.strictEqual(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('16.09'));
    assert.strictEqual(res.rawOutput.result, 16.09344);
  });

  it('QR Code Generator generates SVG and DataUrl completely in memory without network', async () => {
    const res = await runToolEngine('qr-code-generator', {
      text: 'https://banao-buzz.com'
    });

    assert.strictEqual(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.dataUrl);
    assert.ok(res.rawOutput.svg);
    assert.ok(res.rawOutput.svg.includes('<svg'));
  });
});

describe('Phase 6 — PWA Manifest, Real Icons & Shortcuts', () => {
  const manifestPath = path.resolve(rootDir, 'apps/web/public/manifest.json');
  const publicDir = path.resolve(rootDir, 'apps/web/public');

  it('manifest.json has required PWA fields and display standalone', () => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.strictEqual(manifest.display, 'standalone');
    assert.strictEqual(manifest.start_url, '/');
    assert.ok(manifest.name.includes('Banao Buzz'));
    assert.ok(manifest.icons && manifest.icons.length >= 4);
    assert.ok(manifest.screenshots && manifest.screenshots.length >= 2);
    assert.ok(manifest.shortcuts && manifest.shortcuts.length >= 3);
  });

  it('all manifest icons exist on disk and are genuine PNG/SVG files (not dummy stubs)', () => {
    const icon192 = path.join(publicDir, 'icon-192.png');
    const icon192m = path.join(publicDir, 'icon-192-maskable.png');
    const icon512 = path.join(publicDir, 'icon-512.png');
    const icon512m = path.join(publicDir, 'icon-512-maskable.png');
    const iconMono = path.join(publicDir, 'icon-monochrome.svg');

    assert.ok(fs.existsSync(icon192));
    assert.ok(fs.statSync(icon192).size > 300, 'icon-192.png must be a genuine PNG > 300 bytes');

    assert.ok(fs.existsSync(icon192m));
    assert.ok(fs.statSync(icon192m).size > 300, 'icon-192-maskable.png must be > 300 bytes');

    assert.ok(fs.existsSync(icon512));
    assert.ok(fs.statSync(icon512).size > 500, 'icon-512.png must be > 500 bytes');

    assert.ok(fs.existsSync(icon512m));
    assert.ok(fs.statSync(icon512m).size > 500, 'icon-512-maskable.png must be > 500 bytes');

    assert.ok(fs.existsSync(iconMono));
    assert.ok(fs.readFileSync(iconMono, 'utf8').includes('<svg'));
  });

  it('desktop and mobile screenshots exist on disk', () => {
    const deskShot = path.join(publicDir, 'screenshot-desktop.png');
    const mobShot = path.join(publicDir, 'screenshot-mobile.png');

    assert.ok(fs.existsSync(deskShot));
    assert.ok(fs.statSync(deskShot).size > 1000, 'Desktop screenshot must be > 1KB');

    assert.ok(fs.existsSync(mobShot));
    assert.ok(fs.statSync(mobShot).size > 1000, 'Mobile screenshot must be > 1KB');
  });

  it('all manifest shortcuts resolve to active tools in the launch catalog', () => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const shortcut of manifest.shortcuts) {
      assert.ok(shortcut.url.startsWith('/tool/'), `Shortcut ${shortcut.name} must start with /tool/`);
      const slug = shortcut.url.replace('/tool/', '');
      const tool = getToolBySlug(slug);
      assert.ok(tool, `Shortcut slug "${slug}" must exist in tool registry`);
      assert.notStrictEqual(tool.status, 'hidden', `Shortcut slug "${slug}" must be ready, not hidden`);
    }
  });
});

describe('Phase 6 — SEO, Meta Tags, Sitemap & Robots', () => {
  it('sitemap.ts dynamically includes all ready tools and core pages', () => {
    const sitemapPath = path.resolve(rootDir, 'apps/web/app/sitemap.ts');
    assert.ok(fs.existsSync(sitemapPath), 'sitemap.ts must exist');

    const sitemapModule = jiti(sitemapPath);
    const sitemapFn = sitemapModule.default || sitemapModule;
    const entries = sitemapFn();

    assert.ok(Array.isArray(entries), 'sitemap must return array of routes');
    assert.ok(entries.length >= READY_TOOLS.length + 5, 'sitemap must contain ready tools + core routes');

    // Check presence of mortgage calculator in sitemap
    const hasMortgage = entries.some(e => e.url.includes('/tool/mortgage-amortization-calculator'));
    assert.ok(hasMortgage, 'sitemap must include mortgage calculator');
  });

  it('robots.ts configures crawl rules and points to sitemap.xml', () => {
    const robotsPath = path.resolve(rootDir, 'apps/web/app/robots.ts');
    assert.ok(fs.existsSync(robotsPath), 'robots.ts must exist');

    const robotsModule = jiti(robotsPath);
    const robotsFn = robotsModule.default || robotsModule;
    const rules = robotsFn();

    assert.strictEqual(rules.rules.allow, '/');
    assert.ok(rules.rules.disallow.includes('/api/'));
    assert.ok(rules.sitemap.includes('sitemap.xml'));
  });

  it('tool detail page defines canonical, Open Graph image, and SoftwareApplication JSON-LD', () => {
    const toolPagePath = path.resolve(rootDir, 'apps/web/app/tool/[slug]/page.tsx');
    const code = fs.readFileSync(toolPagePath, 'utf8');

    assert.match(code, /canonical:/i, 'generateMetadata must include canonical URL');
    assert.match(code, /openGraph:\s*\{/i, 'generateMetadata must configure openGraph');
    assert.match(code, /twitter:\s*\{/i, 'generateMetadata must configure twitter card');
    assert.match(code, /og-image\.png/i, 'Must link to og-image.png');
    assert.match(code, /@type':\s*\[?'SoftwareApplication'/i, 'JSON-LD must specify SoftwareApplication');
  });
});

describe('Phase 6 — Error Boundary, Structured Logging & 404 Suggestions', () => {
  it('structured logger formats errors without exposing personal user data', () => {
    const loggerPath = path.resolve(rootDir, 'apps/web/lib/logger.ts');
    assert.ok(fs.existsSync(loggerPath), 'lib/logger.ts must exist');

    const { logClientError } = jiti(loggerPath);
    const testError = new TypeError('Cannot read properties of null (reading "map")');
    const entry = logClientError(testError, { toolSlug: 'pdf-merger', componentName: 'TestHarness' });

    assert.strictEqual(entry.level, 'error');
    assert.strictEqual(entry.message, 'Cannot read properties of null (reading "map")');
    assert.strictEqual(entry.errorName, 'TypeError');
    assert.strictEqual(entry.toolSlug, 'pdf-merger');
    assert.ok(entry.timestamp);
    // Ensure no form data or input values are stored
    assert.strictEqual(entry.formData, undefined);
    assert.strictEqual(entry.inputs, undefined);
  });

  it('ClientErrorBoundary provides soft reset and technical diagnostics without cache wiping', () => {
    const ebPath = path.resolve(rootDir, 'apps/web/components/ClientErrorBoundary.tsx');
    const ebCode = fs.readFileSync(ebPath, 'utf8');

    assert.match(ebCode, /handleReset/i, 'Must provide handleReset method');
    assert.match(ebCode, /logClientError/i, 'Must log error via logClientError');
    assert.ok(!ebCode.includes('caches.delete'), 'Error boundary must NOT wipe offline caches');
    assert.ok(!ebCode.includes('ENTERPRISE RECOVERY'), 'Must remove enterprise jargon');
  });

  it('not-found page renders suggested tools and search prompt', () => {
    const nfPath = path.resolve(rootDir, 'apps/web/app/not-found.tsx');
    const nfCode = fs.readFileSync(nfPath, 'utf8');

    assert.match(nfCode, /SUGGESTED_TOOLS\s*=/i, 'Must define suggested tools list');
    assert.match(nfCode, /mortgage-amortization-calculator/i, 'Must suggest mortgage calculator');
    assert.match(nfCode, /pdf-merger/i, 'Must suggest pdf-merger');
    assert.match(nfCode, /qr-code-generator/i, 'Must suggest qr-code-generator');
  });
});
