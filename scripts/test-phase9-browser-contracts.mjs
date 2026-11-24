/**
 * Phase 9 Browser Contracts & Production Quality Test Suite
 * Forensic Audit Verification (Gates A through E)
 *
 * Gate A: Zero Raw JSON Leaked to Normal Users in outputs, copy, or textResults.
 * Gate B: 100% File / PDF / Image tools have an explicit type: 'file' input field.
 * Gate C: Zero Blank ResultView renders across the curated ready catalog.
 * Gate D: Uploaded File Buffer Consumption (4-page PDF buffer accurately reflected).
 * Gate E: Homepage Popular (12) & New (8) slugs integrity + 100% resolution in READY_TOOLS.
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

const { READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { runToolEngine, getToolDefinition, ENGINES } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));
const { FILE_REQUIRED_SLUGS } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/define-tool.ts'));
const { PDFDocument } = jiti(path.resolve(rootDir, 'node_modules/.pnpm/pdf-lib@1.17.1/node_modules/pdf-lib/cjs/index.js'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

describe('Phase 9 Production Remediation Contracts (Gates A - E)', () => {
  it('Gate A: Zero Raw JSON Leaked to Normal Users across all non-JSON tools', async () => {
    assert.ok(READY_TOOLS.length >= 150, `Expected a curated catalog of >= 150 ready tools, got ${READY_TOOLS.length}`);

    for (const tool of READY_TOOLS) {
      const isJsonTool = tool.slug.includes('json') || tool.slug.includes('manifest') || tool.slug.includes('schema') || tool.slug.includes('minifier') || tool.slug.includes('beautifier');
      const def = getToolDefinition(tool.slug || tool.id);
      const sample = def?.examples?.[0]?.values || {};
      const res = await runToolEngine(tool.slug, sample);

      // Tools that need an upload may refuse to run without one. That refusal
      // must be an explicit, human-readable error — never fabricated output.
      if (!res.success) {
        assert.ok(FILE_REQUIRED_SLUGS.has(tool.slug) || def?.needs?.includes('file'),
          `Tool ${tool.slug} failed without a file even though it is not a file tool: ${res.error}`);
        assert.ok(res.error?.message || typeof res.error === 'string', `Tool ${tool.slug} must explain why it did not run`);
        continue;
      }

      assert.ok(res.success, `Tool ${tool.slug} must succeed with sample inputs: ${res.error}`);
      const rv = res.resultView;
      assert.ok(rv, `Tool ${tool.slug} must return a resultView`);

      if (!isJsonTool) {
        if (typeof rv.headline === 'string' && /^\s*[\{\[]/.test(rv.headline)) {
          let leakedJson = false;
          try {
            const parsed = JSON.parse(rv.headline);
            leakedJson = parsed !== null && typeof parsed === 'object';
          } catch {
            // Not valid JSON (e.g. a generated password starting with "{") — not a leak.
          }
          assert.ok(!leakedJson,
            `Tool ${tool.slug} headline must not be raw JSON: ${rv.headline}`);
        }

        if (typeof rv.copyText === 'string') {
          assert.ok(!rv.copyText.includes('"headline":') && !rv.copyText.includes('"details":'),
            `Tool ${tool.slug} copyText must not leak raw internal JSON keys: ${rv.copyText.slice(0, 100)}`);
        }

        if (typeof rv.textResult === 'string' && rv.textResult.trim().length > 0) {
          const trimmed = rv.textResult.trim();
          assert.ok(!trimmed.startsWith('{\n') && !trimmed.startsWith('{"'),
            `Tool ${tool.slug} textResult must be human-readable, not stringified JSON: ${trimmed.slice(0, 80)}`);
        }
      }
    }
  });

  it('Gate B: 100% of file-dependent tools have an explicit type: "file" input field', () => {
    const uniqueDefs = Array.from(new Set(Object.values(ENGINES)));
    assert.ok(uniqueDefs.length > 0, 'Registered tool definitions must not be empty');

    for (const def of uniqueDefs) {
      const isFileTool = FILE_REQUIRED_SLUGS.has(def.slug) || def.needs?.includes('file');
      if (isFileTool) {
        const hasFileInput = def.inputs.some(inp => inp.type === 'file');
        assert.ok(hasFileInput, `Tool ${def.slug} requires files but is missing an input with type: "file"`);
      }
    }
  });

  it('Gate C: Zero Blank ResultView output cards across every ready tool', async () => {
    for (const tool of READY_TOOLS) {
      const def = getToolDefinition(tool.slug || tool.id);
      const sample = def?.examples?.[0]?.values || {};
      const res = await runToolEngine(tool.slug, sample);
      const rv = res.resultView;

      // File tools legitimately refuse to run until a file is chosen.
      if (!res.success) {
        assert.ok(FILE_REQUIRED_SLUGS.has(tool.slug) || def?.needs?.includes('file'),
          `Tool ${tool.slug} failed without a file even though it is not a file tool: ${res.error}`);
        continue;
      }

      const hasBody = (Array.isArray(rv?.details) && rv.details.length > 0) ||
        Boolean(rv?.textResult) ||
        Boolean(rv?.preview) ||
        Boolean(rv?.download) ||
        Boolean(rv?.table?.rows?.length) ||
        Boolean(rv?.customViewer && rv?.customData);

      assert.ok(hasBody, `Tool ${tool.slug} must render at least one visible body section in ResultView`);
    }
  });

  it('Gate D: Uploaded File Buffer Consumption (Processes real 4-page PDF buffer)', async () => {
    // Generate an in-memory 4-page PDF document
    const doc = await PDFDocument.create();
    for (let i = 0; i < 4; i++) {
      const p = doc.addPage([400, 400]);
      p.drawText(`Page Number ${i + 1}`, { x: 50, y: 350 });
    }
    const fourPageBytes = await doc.save();
    const uploadCtx = { files: [{ name: 'user-document.pdf', bytes: fourPageBytes }] };

    const testSlugs = [
      'pdf-compressor',
      'pdf-splitter',
      'pdf-rotate-pages',
      'pdf-delete-pages',
      'pdf-add-text-watermark',
      'pdf-to-plain-text-converter'
    ];

    for (const slug of testSlugs) {
      const res = await runToolEngine(slug, {}, uploadCtx);
      assert.ok(res.success, `Tool ${slug} failed to execute with uploaded PDF buffer: ${res.error}`);

      const rv = res.resultView;
      const combinedOutput = JSON.stringify(rv);
      assert.ok(
        combinedOutput.includes('4') || combinedOutput.includes('page'),
        `Tool ${slug} must process uploaded 4-page PDF (found neither "4" nor "page"): ${combinedOutput}`
      );

      // Verify specific page counts from uploaded 4-page buffer
      if (slug === 'pdf-compressor') {
        const pageCountDetail = rv.details?.find((d) => d.label.toLowerCase().includes('page'));
        assert.equal(pageCountDetail?.value, '4', 'pdf-compressor must reflect 4 pages from uploaded buffer');
      } else if (slug === 'pdf-splitter') {
        const origDetail = rv.details?.find((d) => d.label.toLowerCase().includes('original'));
        assert.ok(origDetail?.value.includes('4'), 'pdf-splitter must show 4 original pages from uploaded buffer');
      } else if (slug === 'pdf-rotate-pages') {
        const rotDetail = rv.details?.find((d) => d.label.toLowerCase().includes('rotated'));
        assert.equal(rotDetail?.value, '4', 'pdf-rotate-pages must show 4 rotated pages from uploaded buffer');
      } else if (slug === 'pdf-delete-pages') {
        const origDetail = rv.details?.find((d) => d.label.toLowerCase().includes('original'));
        assert.equal(origDetail?.value, '4', 'pdf-delete-pages must show 4 original pages from uploaded buffer');
      } else if (slug === 'pdf-add-text-watermark') {
        const stampDetail = rv.details?.find((d) => d.label.toLowerCase().includes('stamped'));
        assert.equal(stampDetail?.value, '4', 'pdf-add-text-watermark must show 4 stamped pages');
      } else if (slug === 'pdf-to-plain-text-converter') {
        const scanDetail = rv.details?.find((d) => d.label.toLowerCase().includes('scanned'));
        assert.equal(scanDetail?.value, '4', 'pdf-to-plain-text-converter must show 4 scanned pages');
      }
    }
  });

  it('Gate E: Homepage Popular (12) & New (8) Slugs Integrity and 100% Resolution', () => {
    const homeFilePath = path.resolve(rootDir, 'apps/web/app/page.tsx');
    const homeContent = fs.readFileSync(homeFilePath, 'utf-8');

    const popMatch = homeContent.match(/const POPULAR_SLUGS = \[([\s\S]*?)\];/);
    const newMatch = homeContent.match(/const NEW_SLUGS = \[([\s\S]*?)\];/);

    assert.ok(popMatch, 'POPULAR_SLUGS array must exist in apps/web/app/page.tsx');
    assert.ok(newMatch, 'NEW_SLUGS array must exist in apps/web/app/page.tsx');

    const popularSlugs = popMatch[1].match(/'([^']+)'/g).map(s => s.replace(/'/g, ''));
    const newSlugs = newMatch[1].match(/'([^']+)'/g).map(s => s.replace(/'/g, ''));

    assert.equal(popularSlugs.length, 12, `Expected 12 popular slugs, found ${popularSlugs.length}`);
    assert.equal(newSlugs.length, 8, `Expected 8 new slugs, found ${newSlugs.length}`);

    const readySlugSet = new Set(READY_TOOLS.map(t => t.slug));

    for (const slug of popularSlugs) {
      assert.ok(readySlugSet.has(slug), `Popular slug "${slug}" from homepage must exist in READY_TOOLS`);
    }

    for (const slug of newSlugs) {
      assert.ok(readySlugSet.has(slug), `New slug "${slug}" from homepage must exist in READY_TOOLS`);
    }
  });

  it('Gate F: Production Remediation Forensic Audit Checks', async () => {
    // 1. Assert that sri-hash-generator produces a real 64-character base64 SHA-384 digest (not starting with YWFhYWFh)
    const sriRes = await runToolEngine('sri-hash-generator', { content: 'function init(){ console.log("SRI Test"); }' });
    assert.ok(sriRes.success, `sri-hash-generator execution failed: ${sriRes.error}`);
    const sha384Match = sriRes.resultView?.headline?.match(/sha384-([A-Za-z0-9+/=]+)/);
    assert.ok(sha384Match, `sri-hash-generator must produce integrity="sha384-..." attribute`);
    const sha384Digest = sha384Match[1];
    assert.equal(sha384Digest.length, 64, `SHA-384 Base64 digest must be exactly 64 characters, got ${sha384Digest.length}`);
    assert.ok(!sha384Digest.startsWith('YWFhYWFh'), `SHA-384 digest must be a real cryptographic digest, not fake padding`);

    // 2. Assert textResult on text/code/csv/legal/expanded-suite-d tools
    const textToolsToVerify = [
      'csv-deduplicator-dirty-row-cleaner',
      'json-to-sql-insert-statement-generator',
      'multi-stack-gitignore-generator',
      'terms-of-service-eula-template-builder',
      'sewing-fabric-yardage-quilt-block-calculator'
    ];

    for (const slug of textToolsToVerify) {
      const def = getToolDefinition(slug);
      assert.ok(def, `Tool ${slug} definition must exist`);
      const sample = def?.examples?.[0]?.values || {};
      const res = await runToolEngine(slug, sample);
      assert.ok(res.success, `Tool ${slug} failed to execute: ${res.error}`);
      assert.ok(res.resultView?.textResult, `Tool ${slug} MUST return a non-empty resultView.textResult`);
      assert.ok(res.resultView.textResult.trim().length > 0, `Tool ${slug} resultView.textResult must not be whitespace`);
    }

    // 3. Assert exif-gps-metadata-remover returns defined resultView.download
    const exifDef = getToolDefinition('exif-gps-metadata-remover');
    const exifSample = exifDef?.examples?.[0]?.values || { photo: 'sample.jpg' };
    const exifRes = await runToolEngine('exif-gps-metadata-remover', exifSample);
    assert.ok(exifRes.success, `exif-gps-metadata-remover failed to execute: ${exifRes.error}`);
    assert.ok(exifRes.resultView?.download, `exif-gps-metadata-remover MUST return a defined resultView.download`);
    assert.ok(exifRes.resultView.download.filename.startsWith('scrubbed-'), `exif-gps-metadata-remover download filename must start with scrubbed-`);
  });
});
