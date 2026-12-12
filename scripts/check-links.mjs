import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Verify Manifest Links
test('Manifest Links & Shortcuts Integrity', () => {
  const manifestPath = path.resolve(rootDir, 'apps/web/public/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json must exist');
  
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  assert.ok(manifest.shortcuts && manifest.shortcuts.length > 0, 'manifest shortcuts must exist');
  
  // Verify tools-data to ensure shortcuts resolve to existing ready tools
  const toolsDataPath = path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts');
  const toolsDataCode = fs.readFileSync(toolsDataPath, 'utf-8');

  for (const shortcut of manifest.shortcuts) {
    assert.ok(shortcut.url.startsWith('/'), `Shortcut URL must be absolute: ${shortcut.url}`);
    if (shortcut.url.startsWith('/tool/')) {
      const slug = shortcut.url.replace('/tool/', '');
      assert.ok(toolsDataCode.includes(`"slug": "${slug}"`), `Manifest shortcut slug "${slug}" must exist in tool registry`);
    }
  }
});

// 2. Verify Legal Pages Existence
test('Legal Routes & Documentation Pages Integrity', () => {
  const legalRoutes = [
    'terms',
    'privacy',
    'data-guarantee',
    'cookies',
    'acceptable-use',
    'open-source'
  ];

  for (const route of legalRoutes) {
    const pagePath = path.resolve(rootDir, `apps/web/app/legal/${route}/page.tsx`);
    assert.ok(fs.existsSync(pagePath), `Legal page /legal/${route}/page.tsx must exist`);
  }
});

// 3. Verify Footer Links
test('Footer Navigation Links Integrity', () => {
  const footerPath = path.resolve(rootDir, 'apps/web/components/Footer.tsx');
  const footerContent = fs.readFileSync(footerPath, 'utf-8');
  
  // The footer builds its link columns from data arrays, so collect literal
  // route values from both `href="..."` and `href: '...'` declarations.
  const hrefMatches = [...footerContent.matchAll(/href[:=]\s*["']([^"']+)["']/g)].map((m) => m[1]);
  assert.ok(hrefMatches.length > 0, 'Footer must contain navigation links');

  const toolsDataPath = path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts');
  const toolsDataCode = fs.readFileSync(toolsDataPath, 'utf-8');

  for (const href of hrefMatches) {
    // On-site, mailto, or the one social link ("Follow us"), which must open safely in a new tab.
    const isSocial = href === 'https://www.instagram.com/banaobuzz';
    assert.ok(href.startsWith('/') || href.startsWith('mailto:') || isSocial, `Footer link must be relative, mailto or the Instagram link: ${href}`);
    if (isSocial) assert.match(footerContent, /rel="noopener noreferrer"/, 'The external footer link must have rel="noopener noreferrer"');
    
    if (href.startsWith('/tool/')) {
      const slug = href.replace('/tool/', '');
      assert.ok(toolsDataCode.includes(`"slug": "${slug}"`), `Footer tool link "${slug}" must exist in tool registry`);
    }
  }
});

// 4. Verify Canonical Tool Detail Route Exists
test('Canonical Tool Page Route Integrity', () => {
  const toolPagePath = path.resolve(rootDir, 'apps/web/app/tool/[slug]/page.tsx');
  assert.ok(fs.existsSync(toolPagePath), 'apps/web/app/tool/[slug]/page.tsx must exist');
});

// 5. Verify Zero Inspector / Raw JSON in default viewers
test('Zero Raw JSON or Inspector in default result presentation', () => {
  const viewersPath = path.resolve(rootDir, 'apps/web/components/surfaces/InteractiveToolViewers.tsx');
  const viewersContent = fs.readFileSync(viewersPath, 'utf-8');
  
  assert.strictEqual(
    viewersContent.includes('▼ Inspect Raw Developer JSON'),
    false,
    'InteractiveToolViewers must not render raw developer JSON inspector in default human UI'
  );
});
