/**
 * Phase 12 Verification Suite: shared tool session (Studio step A)
 * Pure helpers are tested for real behavior; hook/panel wiring is asserted on source.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const { initialInputsFor, resolveCopyText, resolveDownload } = await import(
  pathToFileURL(path.resolve(rootDir, 'apps/web/lib/tool/session.ts')).href
);

describe('Phase 12 — Task 1: pure session helpers', () => {
  it('resolveDownload passes an explicit download through unchanged', () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const out = resolveDownload({ download: { filename: 'merged.pdf', content: bytes, mimeType: 'application/pdf' } }, 'pdf-merger', () => 'x');
    assert.deepEqual({ ...out, content: Array.from(out.content) }, { filename: 'merged.pdf', mimeType: 'application/pdf', content: [1, 2, 3] });
  });

  it('resolveDownload defaults the mime type by content kind', () => {
    const s = resolveDownload({ download: { filename: 'a.txt', content: 'hi' } }, 't', () => 'x');
    assert.equal(s.mimeType, 'text/plain');
    const b = resolveDownload({ download: { filename: 'a.bin', content: new Uint8Array([9]) } }, 't', () => 'x');
    assert.equal(b.mimeType, 'application/octet-stream');
  });

  it('resolveDownload exports a table as valid CSV (quotes doubled, nullish empty)', () => {
    const out = resolveDownload({ table: { headers: ['a', 'b'], rows: [['x"y', null], [1, 2]] } }, 'loan', () => 'x');
    assert.equal(out.filename, 'loan-schedule.csv');
    assert.equal(out.mimeType, 'text/csv;charset=utf-8;');
    // UTF-8 BOM first so Excel opens ₹ and other non-ASCII correctly
    assert.equal(out.content, '﻿"a","b"\n"x""y",""\n"1","2"');
  });

  it('resolveDownload ignores an empty table and falls back to text', () => {
    const out = resolveDownload({ table: { headers: ['a'], rows: [] }, textResult: 'hello' }, 'calc', () => 'human');
    assert.equal(out.filename, 'calc-result.txt');
    assert.equal(out.content, 'hello');
  });

  it('resolveDownload falls back to human text, never raw JSON', () => {
    const out = resolveDownload({ headline: 'Total 5' }, 'calc', () => 'Total 5 (human)');
    assert.equal(out.content, 'Total 5 (human)');
    assert.equal(out.mimeType, 'text/plain;charset=utf-8;');
  });

  it('resolveDownload returns null when there is no output', () => {
    assert.equal(resolveDownload(null, 'x', () => 'h'), null);
  });

  it('resolveCopyText prefers copyText, then human text, and stringifies primitives', () => {
    assert.equal(resolveCopyText({ copyText: 'COPY', headline: 'h' }, () => 'human'), 'COPY');
    assert.equal(resolveCopyText({ headline: 'h' }, () => 'human'), 'human');
    assert.equal(resolveCopyText('plain', () => 'human'), 'plain');
  });

  it('initialInputsFor builds defaults from the field spec, then example, then currency', () => {
    const def = {
      inputs: [
        { id: 'name', type: 'text' },
        { id: 'qty', type: 'number', min: 5 },
        { id: 'amt', type: 'number' },
        { id: 'on', type: 'checkbox' },
        { id: 'kind', type: 'select', defaultValue: 'a' },
        { id: 'rate', type: 'number', defaultValue: 0 }
      ],
      examples: [{ values: { qty: 12 } }]
    };
    assert.deepEqual(initialInputsFor(def, {}, 'INR'), {
      name: '', qty: 12, amt: 0, on: false, kind: 'a', rate: 0, currency: 'INR'
    });
  });

  it('initialInputsFor preserves an explicit zero default (not replaced by the fallback)', () => {
    const out = initialInputsFor({ inputs: [{ id: 'tip', type: 'number', defaultValue: 0, min: 10 }] }, {}, 'INR');
    assert.equal(out.tip, 0);
  });

  it('initialInputsFor without a definition returns the fallback untouched', () => {
    const fb = { input: 'sample' };
    assert.deepEqual(initialInputsFor(null, fb, 'INR'), { input: 'sample' });
  });
});

describe('Phase 12 — Task 2: useToolSession hook', () => {
  const runner = read('apps/web/components/ToolRunner.tsx');
  const hook = read('apps/web/hooks/useToolSession.ts');
  const save = read('apps/web/lib/tool/saveFile.ts');

  it('ToolRunner delegates to the hook and holds no run logic of its own', () => {
    assert.match(runner, /useToolSession\(/);
    for (const banned of ['useState(', 'runToolEngine(', 'executeTool(', 'createObjectURL', 'localStorage']) {
      assert.ok(!runner.includes(banned), `ToolRunner must not contain ${banned}`);
    }
  });

  it('the run handler gates on requireAuth() before it starts work', () => {
    const body = hook.slice(hook.indexOf('const handleExecute'));
    const gate = body.indexOf('requireAuth()');
    assert.ok(gate > -1 && gate < body.indexOf('setExecuting(true)'));
  });

  it('keeps Ctrl/Cmd+Enter and the currency listener, both cleaned up on unmount', () => {
    assert.match(hook, /ctrlKey \|\| e\.metaKey/);
    assert.equal((hook.match(/removeEventListener/g) || []).length >= 2, true);
    assert.match(hook, /CURRENCY_EVENT/);
    assert.match(hook, /banao_recents_v1/);
  });

  it('copy only reports success after the clipboard write succeeds', () => {
    const copy = hook.slice(hook.indexOf('const handleCopy'));
    const write = copy.indexOf('clipboard.writeText');
    const done = copy.indexOf('setCopied(true)');
    assert.ok(write > -1 && done > write, 'setCopied(true) must come after writeText');
    assert.match(copy.slice(0, 700), /await navigator\.clipboard|\.then\(|try \{/);
  });

  it('a second run cannot start while one is in flight (re-entrancy guard)', () => {
    const body = hook.slice(hook.indexOf('const handleExecute'));
    const guard = body.indexOf('executingRef.current');
    assert.ok(guard > -1, 'executingRef guard missing');
    assert.match(body.slice(guard, guard + 80), /return/);
    assert.ok(guard < body.indexOf('setExecuting(true)'), 'guard must precede starting a run');
    assert.match(body, /executingRef\.current = false/, 'guard must be released in finally');
  });

  it('the keyboard shortcut is opt-out so only the active Studio tab listens', () => {
    assert.match(hook, /export function useToolSession\(\s*tool: ToolItem,\s*\{\s*shortcut = true/);
    const effect = hook.slice(hook.indexOf('Ctrl/Cmd + Enter'));
    assert.match(effect.slice(0, 200), /if \(!shortcut\) return/);
  });

  it('downloads revoke their object URLs and use the shared resolver', () => {
    assert.match(save, /revokeObjectURL/);
    assert.match(hook, /resolveDownload\(/);
    assert.match(hook, /saveFile\(/);
  });
});

describe('Phase 12 — Task 3: ResultPanel', () => {
  const panel = read('apps/web/components/tool/ResultPanel.tsx');
  const runner = read('apps/web/components/ToolRunner.tsx');

  it('exports ResultPanel with a polite live region and all three result renderers', () => {
    assert.match(panel, /export function ResultPanel/);
    assert.match(panel, /aria-live="polite"/);
    for (const name of ['ToolErrorState', 'ResultViewRenderer', 'UniversalHumanResultViewer']) {
      assert.match(panel, new RegExp(name));
    }
  });

  it('renders nothing before the first run', () => {
    assert.match(panel, /output === null && errorDetails === null/);
  });

  it('ToolRunner composes ResultPanel instead of inlining result markup', () => {
    assert.match(runner, /<ResultPanel\b/);
    for (const banned of ['<ToolErrorState', '<ResultViewRenderer', 'UniversalHumanResultViewer', 'parseToolError']) {
      assert.ok(!runner.includes(banned), `ToolRunner must not contain ${banned}`);
    }
  });
});

describe('Phase 12 — Run is blocked while a chosen file is still being read', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('the upload form flags reading and always clears the flag (success or failure)', () => {
    const form = read('apps/web/components/surfaces/AutoGeneratedToolForm.tsx');
    has(form, "onChange('__reading', true)");
    // Each upload box tracks its own read, and the flag is recomputed (never left stuck on) when one finishes, fails or is cleared.
    assert.ok((form.match(/reading\.current\[field\.id\] = false;/g) || []).length >= 3, 'cleared on success, on failure and on remove');
    assert.ok((form.match(/onChange\('__reading', anyReading\(\)\)/g) || []).length >= 3, 'the flag follows whatever is still reading');
  });

  it('the Run button waits for the file instead of failing with "Add a file to continue"', () => {
    const pane = read('apps/web/components/tool/ToolInputPane.tsx');
    has(pane, 'inputs.__reading');
    has(pane, 'Reading file…');
    has(read('apps/web/components/ToolRunner.tsx'), 'inputs.__reading');
  });

  it('Ctrl+Enter and other callers are blocked too', () => {
    const hook = read('apps/web/hooks/useToolSession.ts');
    const body = hook.slice(hook.indexOf('const handleExecute'));
    const guard = body.indexOf('inputs.__reading');
    assert.ok(guard > -1 && guard < body.indexOf('setExecuting(true)'), 'handleExecute must return early while reading');
  });
});

describe('Phase 12 — Copy is only offered when there is something worth copying', () => {
  it('a file result whose only text is a caption has nothing to copy; real text always can be copied', async () => {
    const { canCopyResult } = await import(pathToFileURL(path.resolve(rootDir, 'apps/web/lib/tool/session.ts')).href);
    const file = { content: new Uint8Array([1]), filename: 'm.pdf' };
    assert.equal(canCopyResult({ download: file, textResult: 'Merged PDF generated via Banao Buzz', textIsCaption: true }), false);
    assert.equal(canCopyResult({ download: file, copyText: 'Merged PDF generated via Banao Buzz', textIsCaption: true }), false);
    assert.equal(canCopyResult({ download: file, textResult: 'https://example.com' }), true, 'a QR code\'s text is real');
    assert.equal(canCopyResult({ headline: 'Total: 5', copyText: 'Total: 5', textIsCaption: true }), true, 'no file: the summary is the result');
    assert.equal(canCopyResult({ download: file }), false, 'a file and no text at all');
    assert.equal(canCopyResult(null), false);
    assert.equal(canCopyResult('plain'), true);
  });
});
