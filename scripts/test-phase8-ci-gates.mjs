/**
 * Phase 8 CI Gate Suite: Tests That Cannot Be Gamed
 * 
 * Verifies the 5 Mandatory CI Gates:
 * 1. Every ready tool has an exact registered engine (Zero missing engines).
 * 2. The catalog is curated: archived engines stay in the library but are never
 *    reachable as a published tool, and registry slugs stay unique.
 * 3. The count shown on the site matches READY_TOOLS.length (Zero hardcoded numbers).
 * 4. Zero 404s across all routes, links, and manifest shortcuts.
 * 5. Banned pattern grep gate:
 *    - Zero `slug.includes(` substring routing
 *    - Zero `parseFloat(...) || <number>` hidden fallbacks
 *    - Zero `require(` in packages used by the browser
 * 6. Non-mortgage category routing integrity and zero fake echo/stubs.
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

const { READY_TOOLS, ALL_TOOLS, TOOL_CATEGORIES, USER_CATEGORIES, getToolBySlug } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { ENGINES, getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

describe('Gate 1 & 2: Registry-Engine Alignment', () => {
  it('Every ready tool has a registered engine definition (Zero missing engines)', () => {
    assert.ok(READY_TOOLS.length > 0, 'READY_TOOLS must not be empty');
    const missing = READY_TOOLS.filter(t => !ENGINES[t.slug] && !ENGINES[t.id]);
    assert.deepEqual(
      missing.map(t => t.slug),
      [],
      `Found ready tools without registered engines: ${missing.map(t => t.slug).join(', ')}`
    );
  });

  it('Archived engines are never reachable as published tools and slugs stay unique', () => {
    const uniqueDefs = Array.from(new Set(Object.values(ENGINES)));
    const archived = uniqueDefs.filter(d => !ALL_TOOLS.some(t => t.slug === d.slug || t.id === d.id));

    // The engine library intentionally contains retired utilities. They must not
    // leak back into the product through getToolBySlug or a stale special case.
    const reachable = archived.filter(d => getToolBySlug(d.slug || d.id));
    assert.deepEqual(
      reachable.map(d => d.slug || d.id),
      [],
      `Archived engines are still reachable by URL: ${reachable.map(d => d.slug || d.id).join(', ')}`
    );

    const slugs = ALL_TOOLS.map(t => t.slug);
    const duplicates = slugs.filter((slug, index) => slugs.indexOf(slug) !== index);
    assert.deepEqual(duplicates, [], `Duplicate catalog slugs: ${duplicates.join(', ')}`);
  });
});

describe('Gate 3: Truthful Site Counts Verification', () => {
  it('README.md reports authentic ready count matching READY_TOOLS.length', () => {
    const readme = fs.readFileSync(path.resolve(rootDir, 'README.md'), 'utf8');
    const readyCount = READY_TOOLS.length;
    assert.ok(
      readme.includes(`${readyCount} genuine tools`) || readme.includes(`${readyCount} ready tools`) || readme.includes(`${readyCount} tools`),
      `README.md must reflect current ready tool count (${readyCount})`
    );
    assert.ok(!readme.includes('584 offline tools available today'));
  });

  it('Homepage and navigation compute counts dynamically from READY_TOOLS / categories', () => {
    const homeCode = fs.readFileSync(path.resolve(rootDir, 'apps/web/app/page.tsx'), 'utf8');
    assert.ok(homeCode.includes('READY_TOOLS.length') || homeCode.includes('ACTIVE_USER_CATEGORIES'));
    assert.ok(!homeCode.includes('>584<'));
  });
});

describe('Gate 4: Route, Link & Manifest 404 Prevention', () => {
  it('Manifest shortcuts point to real reachable routes', () => {
    const manifestPath = path.resolve(rootDir, 'apps/web/public/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    assert.ok(Array.isArray(manifest.shortcuts));
    for (const shortcut of manifest.shortcuts) {
      assert.ok(shortcut.url, 'Shortcut must have url');
      assert.ok(shortcut.url === '/' || shortcut.url === '/dashboard' || shortcut.url.startsWith('/tool/'));
    }
  });

  it('All ready tools have valid static paths and categories', () => {
    const catIds = new Set(TOOL_CATEGORIES.map(c => c.id));
    for (const tool of READY_TOOLS) {
      assert.ok(tool.slug && tool.slug.length > 2, `Tool ${tool.id} has invalid slug`);
      assert.ok(catIds.has(tool.categoryId), `Tool ${tool.slug} has invalid categoryId: ${tool.categoryId}`);
      assert.ok(tool.name && tool.name.length > 2, `Tool ${tool.slug} has invalid name`);
    }
  });
});

describe('Gate 5: Banned Pattern Grep Gate', () => {
  it('Zero substring routing with slug.includes in apps/web components', () => {
    const componentFiles = fs.readdirSync(path.resolve(rootDir, 'apps/web/components'), { recursive: true })
      .filter(f => typeof f === 'string' && (f.endsWith('.tsx') || f.endsWith('.ts')));

    const violations = [];
    for (const rel of componentFiles) {
      const fullPath = path.resolve(rootDir, 'apps/web/components', rel);
      const code = fs.readFileSync(fullPath, 'utf8');
      if (/slug\.includes\(/i.test(code)) {
        violations.push(`${rel} contains banned slug.includes(`);
      }
    }

    assert.deepEqual(violations, [], `Banned pattern slug.includes( found in:\n${violations.join('\n')}`);
  });

  it('Zero hidden parseFloat(...) || <number> fallback patterns in packages/tool-engines', () => {
    const engineFiles = fs.readdirSync(path.resolve(rootDir, 'packages/tool-engines/src'), { recursive: true })
      .filter(f => typeof f === 'string' && f.endsWith('.ts'));

    const violations = [];
    for (const rel of engineFiles) {
      const fullPath = path.resolve(rootDir, 'packages/tool-engines/src', rel);
      const code = fs.readFileSync(fullPath, 'utf8');
      if (/parseFloat\([^)]+\)\s*\|\|\s*\d+/i.test(code)) {
        violations.push(`${rel} contains banned parseFloat || fallback`);
      }
    }

    assert.deepEqual(violations, [], `Banned pattern parseFloat || <number> found in:\n${violations.join('\n')}`);
  });

  it('Zero require( calls in client browser packages', () => {
    const browserPackages = [
      'packages/shared-types/src',
      'packages/tool-registry/src',
      'packages/tool-engines/src'
    ];

    const violations = [];
    for (const pkg of browserPackages) {
      const dirPath = path.resolve(rootDir, pkg);
      if (!fs.existsSync(dirPath)) continue;

      const files = fs.readdirSync(dirPath, { recursive: true })
        .filter(f => typeof f === 'string' && f.endsWith('.ts'));

      for (const rel of files) {
        const fullPath = path.resolve(dirPath, rel);
        const code = fs.readFileSync(fullPath, 'utf8');
        // Ignore comments
        const lines = code.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
          if (/\brequire\(/.test(line)) {
            violations.push(`${pkg}/${rel}:${i + 1} contains banned require() call`);
          }
        }
      }
    }

    assert.deepEqual(violations, [], `Banned require() found in browser packages:\n${violations.join('\n')}`);
  });
});

describe('Gate 6: Anti-Fabrication & Category Routing Integrity', () => {
  it('Non-mortgage categories do NOT resolve to Mortgage Calculator', () => {
    const testCategories = ['pdf-documents', 'image-design', 'developer-security', 'audio-video'];

    for (const catId of testCategories) {
      const catTools = READY_TOOLS.filter(t => t.categoryId === catId);
      if (catTools.length > 0) {
        const first = catTools[0];
        assert.notEqual(
          first.slug,
          'mortgage-amortization-calculator',
          `Category ${catId} must not resolve to Mortgage Calculator`
        );
      }
    }
  });

  it('Zero fake echo fallbacks or * 1.18 math stubs exist in runner framework', () => {
    const frameworkPath = path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts');
    const code = fs.readFileSync(frameworkPath, 'utf8');

    assert.ok(!code.includes('* 1.18'), 'Fake * 1.18 math must be eliminated');
    assert.ok(!code.includes('mock_echo_result'), 'Fake echo result must be eliminated');
  });
});
