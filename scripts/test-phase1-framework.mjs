/**
 * Phase 1 Exit Gate Test Suite (Section 3.1 & Phase 1 Exit Gate)
 * 1. Calculator Archetype runs end to end through new framework
 * 2. Text Archetype runs end to end through new framework
 * 3. File Archetype runs end to end through new framework
 * 4. Unknown tool ID fails loudly with ToolUserError
 * 5. Input validation error provides clear human message beside the field
 * 6. Zero-fabrication check: Unregistered tool fails instead of returning fake * 1.18 math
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

const { 
  runToolEngine, 
  getToolDefinition,
  validateToolInputs,
  ToolUserError 
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));

const { executeTool } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/runner.ts'));
const { CORE_TOOL_DEFINITIONS } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

describe('Phase 1 — Core Framework Exit Gate', () => {
  it('1. Calculator Archetype: Mortgage Calculator runs end-to-end with exact math', async () => {
    const slug = 'mortgage-amortization-calculator';
    const def = getToolDefinition(slug);
    assert.ok(def, `ToolDefinition must be registered for "${slug}"`);

    const result = await runToolEngine(slug, {
      principal: 300000,
      rate: 6.5,
      years: 30
    });

    assert.equal(result.success, true);
    if (!result.success) return;

    assert.ok(result.resultView.headline.includes('₹1,896.20'), `Expected ₹1,896.20 monthly payment (INR default) in headline, got "${result.resultView.headline}"`);
    assert.ok(result.resultView.details && result.resultView.details.length >= 3, 'Expected at least 3 detail cards');
    assert.ok(result.resultView.badge.includes('6.5%'), 'Expected APR badge');
    assert.ok(result.resultView.copyText.includes('1,896.20'), 'Expected copyText payload');
  });

  it('2. Text Archetype: Case Converter runs end-to-end with clean ResultView', async () => {
    const slug = 'case-converter-camel-snake-kebab';
    const def = getToolDefinition(slug);
    assert.ok(def, `ToolDefinition must be registered for "${slug}"`);

    const result = await runToolEngine(slug, {
      text: 'hello world modern web application',
      targetCase: 'kebab-case'
    });

    assert.equal(result.success, true);
    if (!result.success) return;

    assert.ok(result.resultView.headline.includes('hello-world-modern-web-application'), 'Expected kebab-case in headline');
    assert.equal(result.resultView.textResult, 'hello-world-modern-web-application');
    assert.equal(result.resultView.copyText, 'hello-world-modern-web-application');
  });

  it('3. File Archetype: PDF Merger merges real buffers and rejects empty input', async () => {
    const slug = 'pdf-merger';
    const def = getToolDefinition(slug);
    assert.ok(def, `ToolDefinition must be registered for "${slug}"`);

    // Empty input must fail loudly, never invent a placeholder PDF page.
    const empty = await runToolEngine(slug, { files: [] });
    assert.equal(empty.success, false, 'PDF merger must not fabricate output with no files');

    const { PDFDocument } = require(path.resolve(rootDir, 'packages/tool-engines/node_modules/pdf-lib'));
    const makePdf = async (label) => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([300, 300]);
      page.drawText(label, { x: 20, y: 260, size: 12 });
      return doc.save();
    };

    const result = await runToolEngine(
      slug,
      {},
      { files: [{ name: 'a.pdf', bytes: await makePdf('A') }, { name: 'b.pdf', bytes: await makePdf('B') }] }
    );

    assert.equal(result.success, true, `Expected merge to succeed: ${result.error?.message || ''}`);
    if (!result.success) return;

    assert.ok(result.resultView.headline.includes('Merged PDF Document Ready'), 'Expected merged PDF headline');
    assert.ok(result.resultView.download, 'Expected download action object');
    assert.equal(result.resultView.download.filename, 'merged-document.pdf');
    assert.equal(result.resultView.download.mimeType, 'application/pdf');
    assert.ok(result.resultView.dataUrl?.startsWith('data:application/pdf;base64,'), 'Expected dataUrl in output');
  });

  it('4. Unknown ID fails loudly with ToolUserError', async () => {
    const unknownSlug = 'unknown-ghost-tool-id-999';
    const result = await runToolEngine(unknownSlug, {});

    assert.equal(result.success, false);
    if (result.success) return;

    assert.ok(result.error instanceof ToolUserError || result.error.name === 'ToolUserError', 'Expected ToolUserError instance');
    assert.equal(result.error.title, 'Unknown Tool Engine');
    assert.ok(result.error.message.includes(unknownSlug), `Message should mention "${unknownSlug}"`);
  });

  it('5. Field Validation catches invalid inputs with friendly message', () => {
    const def = getToolDefinition('mortgage-amortization-calculator');
    assert.ok(def);

    const validation = validateToolInputs(def, {
      principal: 'not-a-number',
      rate: 6.5,
      years: 30
    });

    assert.equal(validation.ok, false);
    if (validation.ok) return;

    assert.ok(validation.errors['principal'], 'Expected error on principal field');
    assert.ok(validation.message.includes('valid number'), 'Expected human-friendly number error message');
  });

  it('6. Strict Anti-Fabrication: Unregistered tools fail cleanly instead of computing * 1.18 fake math', async () => {
    const fakeTool = {
      id: 'unregistered-fake-calc',
      slug: 'unregistered-fake-calc',
      title: 'Unregistered Fake Calculator',
      category: 'Calculators & Units',
      categoryId: 'calculators-units',
      inputs: [{ id: 'input', defaultValue: 100 }]
    };

    const res = await executeTool(fakeTool, { input: 100 });
    assert.equal(res.success, false, 'Unregistered tool must NOT succeed');
    assert.ok(res.error.includes('not registered') || res.error.includes('Unverified'), `Expected rejection message, got: ${res.error}`);
    assert.equal(res.data, undefined, 'No fake data payload must be returned');
  });
});
