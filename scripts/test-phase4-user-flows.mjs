/**
 * Phase 4 Verification Suite: Normal-User Experience & 5 Core User Flows
 * Verifies Section 0.5 B & D and Phase 4 Exit Gate:
 * 1. Convert a unit (10 miles to km, 100 C to F, etc.)
 * 2. Compress an image (image-compressor with quality and format options)
 * 3. Merge two PDFs (pdf-merger with valid PDF header and page combination)
 * 4. Calculate an EMI (mortgage-amortization-calculator $300k, 6.5%, 30yr)
 * 5. Make a QR code (qr-code-generator with SVG & DataUrl)
 * 6. Smart Typo-Tolerant Search & Synonym Expansion
 * 7. 6 User-Facing Categories Mapping
 * 8. Routing & Plain Language Compliance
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

// Import runner framework and definitions
const {
  getToolDefinition,
  runToolEngine
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));

// Ensure all tool engines are registered
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

// Import registry utilities
const {
  ALL_TOOLS,
  READY_TOOLS,
  USER_CATEGORIES,
  getUserCategoryForTool,
  getToolsByUserCategory,
  searchToolsSmart,
  SYNONYM_MAP
} = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));

describe('Phase 4 — Scripted User Flow 1: Unit Converter', () => {
  it('converts 10 miles to kilometers (16.09 km)', async () => {
    const res = await runToolEngine('miles-kilometers-converter', {
      value: 10,
      direction: 'mile_to_km'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('16.09'));
    assert.equal(res.rawOutput.value, 10);
    assert.equal(res.rawOutput.result, 16.09344);
  });

  it('converts 100 Celsius to Fahrenheit (212 °F)', async () => {
    const res = await runToolEngine('celsius-fahrenheit-converter', {
      value: 100,
      fromScale: 'C',
      toScale: 'F'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('212'));
    assert.equal(res.rawOutput.result, 212);
  });
});

describe('Phase 4 — Scripted User Flow 2: Image Compressor', () => {
  it('compresses image locally and reports before/after savings', async () => {
    // 500 KB mock image buffer
    const mockImageBytes = new Uint8Array(500 * 1024);
    for (let i = 0; i < mockImageBytes.length; i++) {
      mockImageBytes[i] = (i % 256);
    }

    const res = await runToolEngine('image-compressor', {
      quality: 75,
      format: 'image/webp'
    }, {
      files: [{
        name: 'sample.png',
        bytes: mockImageBytes,
        mimeType: 'image/png'
      }]
    });

    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('Reduced by') || res.resultView.subheadline.includes('Saved'));
    assert.ok(res.rawOutput.compressedSizeBytes < res.rawOutput.originalSizeBytes);
    assert.ok(res.rawOutput.savedPercent > 0);
  });
});

describe('Phase 4 — Scripted User Flow 3: PDF Merger', () => {
  it('merges PDF documents and generates valid PDF header', async () => {
    const { PDFDocument } = require(path.resolve(rootDir, 'node_modules/.pnpm/pdf-lib@1.17.1/node_modules/pdf-lib/cjs/index.js'));
    const makePdf = async (label) => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([300, 300]);
      page.drawText(label, { x: 20, y: 260, size: 12 });
      return doc.save();
    };

    const res = await runToolEngine(
      'pdf-merger',
      { outputFilename: 'combined-user-report.pdf' },
      { files: [{ name: 'one.pdf', bytes: await makePdf('One') }, { name: 'two.pdf', bytes: await makePdf('Two') }] }
    );

    assert.equal(res.success, true, `Expected merge to succeed: ${res.error?.message || ''}`);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('Merged'));
    assert.ok(res.resultView.dataUrl.startsWith('data:application/pdf;base64,'));
    assert.ok(res.resultView.download);
    assert.ok(res.resultView.download.filename.endsWith('.pdf'));

    // Decode and verify PDF magic header %PDF-
    const b64 = res.resultView.dataUrl.split(',')[1];
    const bin = Buffer.from(b64, 'base64');
    const header = bin.subarray(0, 5).toString('ascii');
    assert.equal(header, '%PDF-');
    assert.ok(res.rawOutput.fileCount >= 2);
    assert.ok(res.rawOutput.byteSize > 0);
  });
});

describe('Phase 4 — Scripted User Flow 4: Calculate an EMI', () => {
  it('calculates mortgage EMI accurately ($300k, 6.5%, 30yr = $1,896.20/mo)', async () => {
    const res = await runToolEngine('mortgage-amortization-calculator', {
      principal: 300000,
      rate: 6.5,
      years: 30
    });

    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('1,896.20'));
    assert.equal(res.rawOutput.monthlyPayment, 1896.2);
    assert.ok(res.rawOutput.totalInterest > 380000);
    assert.ok(res.rawOutput.totalPayment > 680000);
  });

  it('calculates personal loan payment ($25k, 5%, 5yr)', async () => {
    const res = await runToolEngine('loan-payment-calculator', {
      principal: 25000,
      rate: 5,
      years: 5
    });

    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('471.78'));
  });
});

describe('Phase 4 — Scripted User Flow 5: QR Code Generator', () => {
  it('generates compliant QR Code with SVG and DataURL', async () => {
    const res = await runToolEngine('qr-code-generator', {
      text: 'https://banao-buzz.com'
    });

    assert.equal(res.success, true);
    assert.ok(res.resultView);
    assert.ok(res.resultView.headline.includes('Generated'));
    assert.ok(res.resultView.dataUrl);
    assert.ok(res.rawOutput.svg);
    assert.ok(res.rawOutput.svg.includes('<svg'));
    assert.ok(res.rawOutput.svg.includes('xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(res.rawOutput.modules >= 21);
  });
});

describe('Phase 4 — Smart Typo-Tolerant Search & Synonyms', () => {
  it('finds mortgage calculator when user types everyday synonym "emi"', () => {
    const results = searchToolsSmart('emi');
    assert.ok(results.length > 0);
    const slugs = results.map(r => r.tool.slug);
    assert.ok(
      slugs.includes('mortgage-amortization-calculator') ||
      slugs.includes('loan-payment-calculator'),
      `Expected loan/mortgage in results for "emi", got: ${slugs.slice(0, 5).join(', ')}`
    );
  });

  it('finds image compressor when user types "compress photo"', () => {
    const results = searchToolsSmart('compress photo');
    assert.ok(results.length > 0);
    assert.equal(results[0].tool.slug, 'image-compressor');
  });

  it('finds pdf merger when user types "pdf join"', () => {
    const results = searchToolsSmart('pdf join');
    assert.ok(results.length > 0);
    assert.equal(results[0].tool.slug, 'pdf-merger');
  });

  it('finds signature tool when user types "sign pdf"', () => {
    const results = searchToolsSmart('sign pdf');
    assert.ok(results.length > 0);
    assert.equal(results[0].tool.slug, 'pdf-e-signature-pad');
  });

  it('tolerates typos: "mils to km" resolves to unit converter', () => {
    const results = searchToolsSmart('mils to km');
    assert.ok(results.length > 0);
    const slugs = results.map(r => r.tool.slug);
    assert.ok(
      slugs.includes('miles-kilometers-converter'),
      `Expected miles-kilometers-converter for typo "mils to km", got: ${slugs.slice(0, 5).join(', ')}`
    );
  });

  it('searches ONLY ready tools (zero hidden tools exposed to users)', () => {
    const allResults = searchToolsSmart('');
    for (const res of allResults) {
      assert.equal(res.tool.status, 'ready', `Tool ${res.tool.slug} in search is not ready!`);
    }
  });
});

describe('Phase 4 — 8 User Categories Mapping', () => {
  it('maps every single ready tool to one of the 8 user categories', () => {
    const validCategoryIds = new Set(USER_CATEGORIES.map(c => c.id));
    assert.equal(validCategoryIds.size, 8);

    for (const tool of READY_TOOLS) {
      const userCat = getUserCategoryForTool(tool);
      assert.ok(
        validCategoryIds.has(userCat),
        `Tool ${tool.slug} mapped to invalid user category "${userCat}"`
      );
    }
  });

  it('has non-zero tools in each of the 8 user categories', () => {
    for (const cat of USER_CATEGORIES) {
      const toolsInCat = getToolsByUserCategory(cat.id);
      assert.ok(
        toolsInCat.length > 0,
        `User category "${cat.name}" (${cat.id}) has 0 tools!`
      );
    }
  });
});

describe('Phase 4 — Plain Language & Anti-Jargon Compliance', () => {
  it('verifies user-facing pages do not contain prohibited jargon words', () => {
    const forbiddenWords = [
      'Odoo',
      'Zoho',
      'Carbon Dark',
      'Workstation',
      'Ephemeral',
      'WASM'
    ];

    const filesToCheck = [
      'apps/web/app/page.tsx',
      'apps/web/app/layout.tsx',
      'apps/web/app/error.tsx',
      'apps/web/app/not-found.tsx',
      'apps/web/components/Navbar.tsx',
      'apps/web/components/Footer.tsx',
      'apps/web/components/ToolCard.tsx',
      'apps/web/components/ToolRunner.tsx',
      'apps/web/components/CommandPalette.tsx',
      'apps/web/app/tool/[slug]/page.tsx'
    ];

    for (const relPath of filesToCheck) {
      const fullPath = path.resolve(rootDir, relPath);
      if (!fs.existsSync(fullPath)) continue;
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const word of forbiddenWords) {
        const regex = new RegExp(`\\b${word}\\b`, 'i');
        const matches = content.match(regex);
        assert.ok(
          !matches,
          `Found forbidden jargon word "${word}" in user-facing file: ${relPath}`
        );
      }
    }
  });
});
