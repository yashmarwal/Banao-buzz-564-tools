/**
 * Phase 52: chains. A step's result goes into the next step's input, a failure stops the chain and says why, a step's
 * own settings never replace a file that arrives, and a chain can only be saved when its name and steps are sound.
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
const { runChain, checkChainName, checkChainSteps, CHAIN_MAX_STEPS } = jiti(path.resolve(rootDir, 'apps/web/lib/studio/chain.ts'));

// Fake tools: what matters is the shape of their inputs and outputs, not what they compute.
const TOOLS = {
  'make-text': { slug: 'make-text', title: 'Make text', inputs: [{ id: 'text', label: 'Text', type: 'textarea' }] },
  'count-words': {
    slug: 'count-words', title: 'Count words',
    inputs: [{ id: 'words', label: 'Words', type: 'textarea' }, { id: 'mode', label: 'Mode', type: 'select' }]
  },
  'make-pdf': { slug: 'make-pdf', title: 'Make PDF', inputs: [{ id: 'text', label: 'Text', type: 'textarea' }] },
  'pdf-tool': { slug: 'pdf-tool', title: 'PDF tool', inputs: [{ id: 'file', label: 'PDF', type: 'file', accept: 'application/pdf', required: true }] },
  'text-only': { slug: 'text-only', title: 'Text only', inputs: [{ id: 'note', label: 'Note', type: 'text' }] }
};
const DEFAULTS = { 'count-words': { mode: 'words' } };

function fakeDeps(outputs, calls = []) {
  return {
    toolFor: (slug) => TOOLS[slug] ?? null,
    defaultsFor: (slug) => DEFAULTS[slug] ?? {},
    run: async (slug, inputs) => {
      calls.push({ slug, inputs });
      const out = outputs[slug];
      if (out === undefined) return { success: false, message: `${slug} failed on purpose` };
      return { success: true, output: out };
    },
    newId: (() => { let n = 0; return () => `id-${++n}`; })(),
    now: () => 1
  };
}

const TEXT_OUT = { headline: 'Hello', textResult: 'Hello world' };
const PDF_OUT = {
  headline: 'Made a PDF',
  download: { filename: 'made.pdf', mimeType: 'application/pdf', content: new TextEncoder().encode('%PDF-1.4 fake') }
};

describe('Phase 52 — a result goes into the next step', () => {
  it('text from one step becomes the text input of the next, and the next step\'s own settings are kept', async () => {
    const calls = [];
    const results = await runChain(
      [
        { id: 'a', slug: 'make-text', settings: { text: 'ignored: the first step has its own text' } },
        { id: 'b', slug: 'count-words', settings: { mode: 'chars' } }
      ],
      fakeDeps({ 'make-text': TEXT_OUT, 'count-words': { headline: 'counted' } }, calls)
    );
    assert.equal(results.length, 2);
    assert.ok(results.every((r) => r.ok));
    assert.equal(calls[1].inputs.words, 'Hello world', 'the first result went into the second step');
    assert.equal(calls[1].inputs.mode, 'chars', 'the step\'s own setting was used');
  });

  it('a step with no setting of its own uses the tool\'s default', async () => {
    const calls = [];
    await runChain([{ id: 'a', slug: 'count-words', settings: {} }], fakeDeps({ 'count-words': { headline: 'x' } }, calls));
    assert.equal(calls[0].inputs.mode, 'words');
  });

  it('a file from one step goes into a step that takes that file', async () => {
    const calls = [];
    const results = await runChain(
      [{ id: 'a', slug: 'make-pdf', settings: {} }, { id: 'b', slug: 'pdf-tool', settings: {} }],
      fakeDeps({ 'make-pdf': PDF_OUT, 'pdf-tool': { headline: 'done' } }, calls)
    );
    assert.ok(results.every((r) => r.ok));
    assert.equal(calls[1].inputs.fileName, 'made.pdf');
    assert.ok(Array.isArray(calls[1].inputs.__uploadedFiles));
  });
});

describe('Phase 52 — a chain stops where it cannot go on, and says why', () => {
  it('a failing step stops the chain: the steps after it do not run', async () => {
    const calls = [];
    const results = await runChain(
      [{ id: 'a', slug: 'make-text', settings: {} }, { id: 'b', slug: 'count-words', settings: {} }, { id: 'c', slug: 'text-only', settings: {} }],
      fakeDeps({ 'make-text': TEXT_OUT }, calls) // count-words has no output, so it fails
    );
    assert.equal(results.length, 2);
    assert.equal(results[1].ok, false);
    assert.equal(results[1].message, 'count-words failed on purpose');
    assert.equal(calls.some((c) => c.slug === 'text-only'), false, 'the step after the failure never ran');
  });

  it('a file result cannot go into a step that only takes text: the chain says what is wrong', async () => {
    const calls = [];
    const results = await runChain(
      [{ id: 'a', slug: 'make-pdf', settings: {} }, { id: 'b', slug: 'count-words', settings: {} }],
      fakeDeps({ 'make-pdf': PDF_OUT, 'count-words': { headline: 'x' } }, calls)
    );
    assert.equal(results[1].ok, false);
    assert.match(results[1].message, /cannot take that/);
    assert.equal(calls.length, 1, 'the text step was not run with the wrong input');
  });

  it('a chain that starts with a step that needs an uploaded file says to start elsewhere, and runs nothing', async () => {
    const calls = [];
    const results = await runChain([{ id: 'a', slug: 'pdf-tool', settings: {} }], fakeDeps({ 'pdf-tool': { headline: 'x' } }, calls));
    assert.equal(results[0].ok, false);
    assert.match(results[0].message, /works on a file you upload/);
    assert.equal(calls.length, 0);
  });

  it('a tool that has been removed is reported, and the chain stops', async () => {
    const results = await runChain([{ id: 'a', slug: 'gone-tool', settings: {} }], fakeDeps({}));
    assert.equal(results[0].ok, false);
    assert.equal(results[0].message, 'This tool is no longer available.');
  });

  it('a step\'s settings can never stand in for the file that arrives', async () => {
    const calls = [];
    await runChain(
      [{ id: 'a', slug: 'make-pdf', settings: {} }, { id: 'b', slug: 'pdf-tool', settings: { file: 'not a file' } }],
      fakeDeps({ 'make-pdf': PDF_OUT, 'pdf-tool': { headline: 'x' } }, calls)
    );
    assert.notEqual(calls[1].inputs.file, 'not a file');
  });
});

describe('Phase 52 — what a chain must look like to be saved', () => {
  it('needs a name, of sensible length', () => {
    assert.ok(checkChainName('   '));
    assert.ok(checkChainName('x'.repeat(61)));
    assert.equal(checkChainName('Invoice pack'), null);
  });

  it('needs between one and ten steps, each with a tool chosen', () => {
    assert.ok(checkChainSteps([]));
    assert.ok(checkChainSteps(Array.from({ length: CHAIN_MAX_STEPS + 1 }, (_, i) => ({ id: `s${i}`, slug: 'make-text', settings: {} }))));
    assert.ok(checkChainSteps([{ id: 'a', slug: '', settings: {} }]));
    assert.equal(checkChainSteps([{ id: 'a', slug: 'make-text', settings: {} }]), null);
  });

  it('keeps the settings small', () => {
    assert.ok(checkChainSteps([{ id: 'a', slug: 'make-text', settings: { text: 'x'.repeat(5000) } }]));
  });
});
