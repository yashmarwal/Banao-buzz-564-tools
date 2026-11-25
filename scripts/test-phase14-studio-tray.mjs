/**
 * Phase 14 Verification Suite: Studio Tray and "Send to" (step C)
 * The tray module is tested for real behavior; component wiring is asserted on source.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.resolve(rootDir, rel));
const tray = await import(pathToFileURL(path.resolve(rootDir, 'apps/web/lib/studio/tray.ts')).href);
const {
  MAX_TRAY_ITEMS, trayReducer, acceptsMime, targetField, compatibleTools, prefillFor,
  dataUrlToBytes, bytesToDataUrl, resultToTrayItems
} = tray;

const item = (id, over = {}) => ({ id, kind: 'text', name: id, mimeType: 'text/plain', text: id, size: id.length, source: 't', createdAt: 1, ...over });
const ids = (list) => list.map((i) => i.id);

describe('Phase 14 — Task 1: tray reducer', () => {
  it('adds newest first, keeping a batch in its own order', () => {
    let s = trayReducer([], { type: 'add', items: [item('a')] });
    s = trayReducer(s, { type: 'add', items: [item('b'), item('c')] });
    assert.deepEqual(ids(s), ['b', 'c', 'a']);
  });

  it('keeps at most 12 items and drops the oldest', () => {
    assert.equal(MAX_TRAY_ITEMS, 12);
    let s = [];
    for (let i = 1; i <= 13; i++) s = trayReducer(s, { type: 'add', items: [item(`a${i}`)] });
    assert.equal(s.length, 12);
    assert.equal(s[0].id, 'a13');
    assert.ok(!ids(s).includes('a1'));
  });

  it('removes one item (unknown id is a no-op) and clears all', () => {
    const s = [item('a'), item('b'), item('c')];
    assert.deepEqual(ids(trayReducer(s, { type: 'remove', id: 'b' })), ['a', 'c']);
    assert.deepEqual(trayReducer(s, { type: 'remove', id: 'zzz' }), s);
    assert.deepEqual(trayReducer(s, { type: 'clear' }), []);
  });
});

describe('Phase 14 — Task 1: file type matching', () => {
  it('no accept (or */*) accepts anything', () => {
    for (const accept of [undefined, '', '*/*']) assert.equal(acceptsMime(accept, 'application/pdf', 'a.pdf'), true, String(accept));
  });

  it('matches exact MIME types, wildcards and extensions', () => {
    assert.equal(acceptsMime('application/pdf', 'application/pdf', 'a.pdf'), true);
    assert.equal(acceptsMime('application/pdf', 'image/png', 'a.png'), false);
    assert.equal(acceptsMime('image/*', 'image/png', 'a.png'), true);
    assert.equal(acceptsMime('image/*', 'application/pdf', 'a.pdf'), false);
    assert.equal(acceptsMime('.pdf', 'application/octet-stream', 'Report.PDF'), true);
    assert.equal(acceptsMime('.pdf', 'application/pdf', 'a.docx'), false);
  });

  it('handles comma lists, case and MIME parameters', () => {
    assert.equal(acceptsMime('application/pdf, image/png', 'image/png', 'a.png'), true);
    assert.equal(acceptsMime('Application/PDF', 'application/pdf; charset=binary', 'a.pdf'), true);
  });
});

describe('Phase 14 — Task 1: choosing where an item goes', () => {
  const text = item('t', { kind: 'text', text: 'hello' });
  const pdf = item('p', { kind: 'file', name: 'a.pdf', mimeType: 'application/pdf', bytes: new Uint8Array([1, 2, 3]), size: 3 });

  it('text goes to the first textarea, else the first text field, else nowhere', () => {
    assert.equal(targetField(text, [{ id: 'n', type: 'number' }, { id: 't', type: 'text' }, { id: 'ta', type: 'textarea' }]).id, 'ta');
    assert.equal(targetField(text, [{ id: 'n', type: 'number' }, { id: 't', type: 'text' }]).id, 't');
    assert.equal(targetField(text, [{ id: 'n', type: 'number' }]), null);
    assert.equal(targetField(text, [{ id: 'f', type: 'file' }]), null);
  });

  it('a file goes to the first file field that accepts its type', () => {
    const fields = [{ id: 'img', type: 'file', accept: 'image/*' }, { id: 'doc', type: 'file', accept: 'application/pdf' }];
    assert.equal(targetField(pdf, fields).id, 'doc');
    assert.equal(targetField(item('i', { kind: 'file', name: 'a.png', mimeType: 'image/png' }), fields).id, 'img');
    assert.equal(targetField(item('c', { kind: 'file', name: 'a.csv', mimeType: 'text/csv' }), fields), null);
    assert.equal(targetField(pdf, [{ id: 'any', type: 'file' }]).id, 'any');
    assert.equal(targetField(pdf, [{ id: 'ta', type: 'textarea' }]), null);
  });

  it('compatibleTools skips the source, ignores incompatible tools and sorts by title', () => {
    const tools = [
      { slug: 'zeta', title: 'Zeta', inputs: [{ id: 'ta', type: 'textarea' }] },
      { slug: 'alpha', title: 'Alpha', inputs: [{ id: 'ta', type: 'textarea' }] },
      { slug: 'num', title: 'Num', inputs: [{ id: 'n', type: 'number' }] }
    ];
    assert.deepEqual(compatibleTools(text, tools).map((t) => t.title), ['Alpha', 'Zeta']);
    assert.deepEqual(compatibleTools(text, tools, 'zeta').map((t) => t.slug), ['alpha']);
    assert.equal(compatibleTools(text, tools)[0].field.id, 'ta');
  });
});

describe('Phase 14 — Task 1: prefill shape and data URLs', () => {
  it('text fills just the chosen field', () => {
    assert.deepEqual(prefillFor(item('t', { text: 'hello' }), { id: 'ta', type: 'textarea' }), { ta: 'hello' });
  });

  it('a file prefill matches the upload form shape exactly', () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const pdf = item('p', { kind: 'file', name: 'a.pdf', mimeType: 'application/pdf', bytes, size: 3 });
    const out = prefillFor(pdf, { id: 'file', type: 'file' });
    assert.deepEqual(Array.from(out.file), [1, 2, 3]);
    assert.equal(out.fileName, 'a.pdf');
    assert.ok(out.dataUrl.startsWith('data:application/pdf;base64,'));
    assert.equal(out.__uploadedFiles.length, 1);
    assert.equal(out.__uploadedFiles[0].name, 'a.pdf');
    assert.equal(out.__uploadedFiles[0].size, 3);
    assert.deepEqual(Array.from(out.__uploadedFiles[0].bytes), [1, 2, 3]);
    assert.equal(out.__uploadedFiles[0].dataUrl, out.dataUrl);
    const back = dataUrlToBytes(out.dataUrl);
    assert.equal(back.mimeType, 'application/pdf');
    assert.deepEqual(Array.from(back.bytes), [1, 2, 3]);
  });

  it('dataUrlToBytes reads base64 and plain data URLs and rejects junk', () => {
    const b64 = dataUrlToBytes('data:text/plain;base64,aGk=');
    assert.equal(b64.mimeType, 'text/plain');
    assert.deepEqual(Array.from(b64.bytes), [104, 105]);
    const plain = dataUrlToBytes('data:image/svg+xml,%3Csvg%3E');
    assert.equal(plain.mimeType, 'image/svg+xml');
    assert.equal(new TextDecoder().decode(plain.bytes), '<svg>');
    assert.equal(dataUrlToBytes('not a data url'), null);
    assert.equal(dataUrlToBytes(''), null);
  });

  it('bytesToDataUrl handles large files without overflowing the call stack', () => {
    const url = bytesToDataUrl(new Uint8Array(300000).fill(7), 'application/octet-stream');
    assert.ok(url.startsWith('data:application/octet-stream;base64,'));
    assert.equal(dataUrlToBytes(url).bytes.length, 300000);
  });
});

describe('Phase 14 — Task 1: turning a result into tray items', () => {
  const mkOpts = () => {
    let n = 0;
    return { toolTitle: 'PDF Merger', source: 'pdf-merger', now: 5, newId: () => `id${++n}` };
  };

  it('a Uint8Array download becomes a file item', () => {
    const bytes = new Uint8Array([1, 2]);
    const [f] = resultToTrayItems({ download: { filename: 'm.pdf', content: bytes, mimeType: 'application/pdf' } }, mkOpts());
    assert.deepEqual({ kind: f.kind, name: f.name, mimeType: f.mimeType, size: f.size, source: f.source, createdAt: f.createdAt, id: f.id },
      { kind: 'file', name: 'm.pdf', mimeType: 'application/pdf', size: 2, source: 'pdf-merger', createdAt: 5, id: 'id1' });
    assert.deepEqual(Array.from(f.bytes), [1, 2]);
  });

  it('a data URL download is decoded to bytes', () => {
    const [f] = resultToTrayItems({ download: { filename: 'p.png', content: 'data:image/png;base64,AQID', mimeType: 'image/png' } }, mkOpts());
    assert.deepEqual(Array.from(f.bytes), [1, 2, 3]);
    assert.equal(f.mimeType, 'image/png');
  });

  it('a text download is stored as UTF-8 bytes', () => {
    const [f] = resultToTrayItems({ download: { filename: 'r.csv', content: 'a,b\n1,2', mimeType: 'text/csv' } }, mkOpts());
    assert.equal(f.size, 7);
    assert.equal(new TextDecoder().decode(f.bytes), 'a,b\n1,2');
  });

  it('text results become text items (textResult first, copyText as fallback)', () => {
    const [a] = resultToTrayItems({ textResult: 'hello' }, mkOpts());
    assert.deepEqual({ kind: a.kind, name: a.name, text: a.text, mimeType: a.mimeType, size: a.size }, { kind: 'text', name: 'PDF Merger result', text: 'hello', mimeType: 'text/plain', size: 5 });
    assert.equal(resultToTrayItems({ copyText: 'copy me' }, mkOpts())[0].text, 'copy me');
  });

  it('a file plus only a copy-text caption yields just the file (the PDF Merger caption is not a result)', () => {
    const out = resultToTrayItems(
      { copyText: 'Merged PDF Document generated via Banao Buzz', download: { filename: 'merged-document.pdf', content: new Uint8Array([1, 2, 3]), mimeType: 'application/pdf' } },
      mkOpts()
    );
    assert.equal(out.length, 1);
    assert.equal(out[0].kind, 'file');
  });

  it('a file plus text the normaliser copied from the caption (textIsCaption) yields just the file', () => {
    const out = resultToTrayItems(
      { textResult: 'Merged PDF Document generated via Banao Buzz', textIsCaption: true, download: { filename: 'merged-document.pdf', content: new Uint8Array([1]), mimeType: 'application/pdf' } },
      mkOpts()
    );
    assert.deepEqual(out.map((i) => i.kind), ['file']);
    // with no file, a caption is still the only thing there is to send
    assert.equal(resultToTrayItems({ textResult: 'Total: 5 units', textIsCaption: true }, mkOpts()).length, 1);
  });

  it('a file plus an explicit text result (the content of a QR code) still yields both', () => {
    const out = resultToTrayItems(
      { textResult: 'https://example.com', copyText: 'https://example.com', download: { filename: 'qr.svg', content: '<svg/>', mimeType: 'image/svg+xml' } },
      mkOpts()
    );
    assert.deepEqual(out.map((i) => i.kind).sort(), ['file', 'text']);
  });

  it('a result with both a file and text yields two items with unique ids', () => {
    const out = resultToTrayItems({ textResult: 'summary', download: { filename: 'x.bin', content: new Uint8Array([9]), mimeType: 'application/octet-stream' } }, mkOpts());
    assert.equal(out.length, 2);
    assert.deepEqual(out.map((i) => i.kind).sort(), ['file', 'text']);
    assert.equal(new Set(ids(out)).size, 2);
  });

  it('errors, empty results and unsupported download contents yield nothing', () => {
    assert.deepEqual(resultToTrayItems(null, mkOpts()), []);
    assert.deepEqual(resultToTrayItems({ error: 'boom', textResult: 'x' }, mkOpts()), []);
    assert.deepEqual(resultToTrayItems({ headline: 'only a headline' }, mkOpts()), []);
    assert.deepEqual(resultToTrayItems({ download: { filename: 'x', content: new Blob(['x']), mimeType: 'text/plain' } }, mkOpts()), []);
    assert.deepEqual(resultToTrayItems({ download: { filename: 'x', mimeType: 'text/plain' } }, mkOpts()), []);
  });
});

describe('Phase 14 — Task 2: tool panel accepts a prefill', () => {
  it('applies each prefill token exactly once, replacing inputs for the target field and clearing the old result', () => {
    const panel = read('apps/web/components/studio/StudioToolPanel.tsx') + read('apps/web/hooks/useToolPrefill.ts'); // the effect lives in useToolPrefill, shared with the phone panel
    for (const s of ['prefill?: { token: number; values: Record<string, any> }', 'appliedPrefillToken', 'prefill.token',
      'setInputs((prev) => ({ ...prev, ...prefill.values }))', 'setOutput(null)', 'setErrorDetails(null)', 'setFieldErrors({})']) {
      assert.ok(panel.includes(s), `expected to find: ${s}`);
    }
  });

  it('re-applies after the effect is torn down and re-run (React dev double-run, remounts), so a sent file is never lost', () => {
    const panel = read('apps/web/hooks/useToolPrefill.ts');
    const effect = panel.slice(panel.indexOf('appliedPrefillToken.current === prefill.token'));
    assert.ok(/return \(\) => \{\s*appliedPrefillToken\.current = null;/.test(effect), 'cleanup must forget the applied token');
  });
});

describe('Phase 14 — Task 3: Send to wiring', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('the actions context exposes addToTray, sendTo and the tool list', () => {
    const ctx = read('apps/web/components/studio/StudioActions.tsx');
    for (const s of ['StudioActionsContext', 'useStudioActions', 'addToTray', 'sendTo', 'tools']) has(ctx, s);
  });

  it('SendToMenu is a real, keyboard-operable menu with an honest empty state', () => {
    const menu = read('apps/web/components/studio/SendToMenu.tsx');
    for (const s of ['aria-haspopup="menu"', 'aria-expanded', 'role="menu"', 'role="menuitem"', 'Escape', 'ArrowDown',
      'compatibleTools', 'No tool in the library can take this yet']) has(menu, s);
  });

  it('SendToMenu has a filter for long lists, with its own empty state', () => {
    const menu = read('apps/web/components/studio/SendToMenu.tsx');
    for (const s of ['aria-label="Filter tools"', 'type="search"', 'No tool matches', 'FILTER_THRESHOLD']) has(menu, s);
  });

  it('ResultPanel lets a host add actions without knowing about the Tray', () => {
    has(read('apps/web/components/tool/ResultPanel.tsx'), 'extraActions');
  });

  it('StudioToolPanel offers Send to Tray and Send to… for a successful result, with fresh ids per click', () => {
    const panel = read('apps/web/components/studio/StudioToolPanel.tsx') + read('apps/web/hooks/useSendableItems.ts'); // resolving a result into items lives in useSendableItems
    for (const s of ['useStudioActions', 'resultToTrayItems', 'Send to Tray', '<SendToMenu', 'extraActions=', 'arrayBuffer()']) has(panel, s);
    has(panel, 'id: newId()');
  });

  it('StudioShell owns the tray state and turns Send to into an opened, prefilled tab', () => {
    const shell = read('apps/web/components/studio/StudioShell.tsx') + read('apps/web/hooks/useStudioWorkspace.ts') + read('apps/web/lib/studio/registry.ts'); // tray state lives in useStudioWorkspace since step D
    for (const s of ['trayReducer', 'StudioActionsContext.Provider', 'prefill={', 'targetField(', 'prefillFor(', 'getToolDefinition']) has(shell, s);
  });
});

describe('Phase 14 — Task 4: Tray drawer', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('formatBytes gives short human sizes', () => {
    const { formatBytes } = tray;
    assert.equal(formatBytes(0), '0 B');
    assert.equal(formatBytes(1), '1 B');
    assert.equal(formatBytes(1023), '1023 B');
    assert.equal(formatBytes(1024), '1 KB');
    assert.equal(formatBytes(1536), '1.5 KB');
    assert.equal(formatBytes(12 * 1024), '12 KB');
    assert.equal(formatBytes(5 * 1024 * 1024), '5 MB');
    assert.equal(formatBytes(1.25 * 1024 * 1024), '1.3 MB');
  });

  it('TrayDrawer lists items with per-item actions and a helpful empty state', () => {
    const drawer = read('apps/web/components/studio/TrayDrawer.tsx');
    for (const s of ['export function TrayDrawer', 'aria-label="Tray"', 'id="studio-tray"', 'Clear all', 'saveFile(',
      '<SendToMenu', 'aria-label={`Remove ', 'Download', 'Copy', 'Nothing in the Tray yet', 'Send to Tray']) has(drawer, s);
  });

  it('TabStrip has a Tray toggle with a count and aria-expanded', () => {
    const tabs = read('apps/web/components/studio/TabStrip.tsx');
    for (const s of ['trayCount', 'onToggleTray', "aria-controls={trayOpen ? 'studio-tray' : undefined}"]) has(tabs, s);
  });

  it('StudioShell renders the drawer and keeps it reachable with no tabs open', () => {
    // "Open Tray" is in the empty state, which moved to its own component in step D
    const shell = read('apps/web/components/studio/StudioShell.tsx') + read('apps/web/components/studio/StudioEmptyState.tsx');
    for (const s of ['<TrayDrawer', 'trayOpen', 'onToggleTray', 'Open Tray']) has(shell, s);
  });
});

describe('Phase 14 — Review fixes: where text may go (real behavior)', () => {
  const text = (t) => item('t', { kind: 'text', text: t });

  it('multi-line text (a report) only ever goes to a textarea', () => {
    const report = 'IMAGE COMPRESSOR\n=====\nReduced by 77%';
    assert.equal(targetField(text(report), [{ id: 'ta', type: 'textarea' }]).id, 'ta');
    assert.equal(targetField(text(report), [{ id: 'pages', type: 'text' }]), null);
  });

  it('a short single line may fill a single-line text field, but an overlong one may not', () => {
    assert.equal(targetField(text('1-3'), [{ id: 'pages', type: 'text' }]).id, 'pages');
    assert.equal(targetField(text('x'.repeat(201)), [{ id: 'pages', type: 'text' }]), null);
    assert.equal(targetField(text('x'.repeat(200)), [{ id: 'pages', type: 'text' }]).id, 'pages');
  });

  it('text is never poured into a tool that is really about a file', () => {
    assert.equal(targetField(text('hello'), [{ id: 'file', type: 'file' }, { id: 'title', type: 'text' }]), null);
    assert.equal(targetField(text('hello'), [{ id: 'file', type: 'file' }, { id: 'notes', type: 'textarea' }]).id, 'notes');
  });
});

describe('Phase 14 — Review fixes: wiring', () => {
  const has = (src, s) => assert.ok(src.includes(s), `expected to find: ${s}`);

  it('a prefill is consumed once applied, so reopening a tool starts empty and the bytes are released', () => {
    has(read('apps/web/components/studio/StudioToolPanel.tsx'), 'onPrefillApplied');
    has(read('apps/web/components/studio/StudioShell.tsx'), 'onPrefillApplied=');
    has(read('apps/web/hooks/useStudioWorkspace.ts'), 'setPrefills((prev) =>');
  });

  it('the Send to… popover is positioned against the viewport so no scrolling container can clip it', () => {
    const menu = read('apps/web/components/studio/SendToMenu.tsx');
    for (const s of ['getBoundingClientRect', 'fixed', 'window.innerWidth', "e.key === 'Tab'", "'Home'", "'End'"]) has(menu, s);
  });

  it('the filter input sits outside the role="menu" list (a search box is not a valid menu child)', () => {
    const menu = read('apps/web/components/studio/SendToMenu.tsx');
    // '<input' is the JSX tag (the selector string 'input[type="search"]' used for focusing is not)
    assert.ok(menu.indexOf('<input') > -1 && menu.indexOf('<input') < menu.indexOf('role="menu"'), 'filter must come before, not inside, the menu list');
  });

  it('ArrowUp from the filter box goes to the last item', () => {
    has(read('apps/web/components/studio/SendToMenu.tsx'), 'at <= 0');
  });

  it('Tray focus is never dropped to the page: toggle regains focus on close, buttons hand focus on, aria-controls only while open', () => {
    const tabs = read('apps/web/components/studio/TabStrip.tsx');
    has(tabs, "aria-controls={trayOpen ? 'studio-tray' : undefined}");
    has(tabs, 'data-studio-tray-toggle');
    const drawer = read('apps/web/components/studio/TrayDrawer.tsx');
    for (const s of ['data-tray-remove', 'closeRef', 'requestAnimationFrame']) has(drawer, s);
    has(read('apps/web/components/studio/StudioShell.tsx'), 'data-studio-tray-toggle');
  });

  it('the Send buttons never offer the previous result while a new one is being read', () => {
    const panel = read('apps/web/hooks/useSendableItems.ts');
    const start = panel.indexOf('let cancelled = false;');
    const beforeAsync = panel.slice(start, panel.indexOf('(async () => {', start));
    assert.ok(beforeAsync.includes('setSendable([])'), 'clear the old items synchronously, before the async read starts');
  });

  it('the newest upload wins, and clearing a file cancels any read in flight', () => {
    const form = read('apps/web/components/surfaces/AutoGeneratedToolForm.tsx');
    has(form, 'uploadSeq');
    assert.ok((form.match(/uploadSeq\.current/g) || []).length >= 4);
  });

  it('big files convert to a data URL without allocating a JS array per chunk; the empty Tray says how long things are kept', () => {
    assert.ok(!read('apps/web/lib/studio/tray.ts').includes('Array.from(bytes.subarray'));
    has(read('apps/web/components/studio/TrayDrawer.tsx'), 'stay on this device for 24 hours');
  });
});

describe('Phase 14 — The Send to… menu survives scrolling', () => {
  it('scrolling moves the menu with its button; it only closes when the button leaves the screen', () => {
    const menu = read('apps/web/components/studio/SendToMenu.tsx');
    const start = menu.indexOf('const reposition');
    assert.ok(start > -1, 'reposition handler missing');
    const body = menu.slice(start, menu.indexOf('const onScroll'));
    assert.ok(body.includes('place()'), 'must follow the button');
    assert.ok(body.includes('window.innerHeight'), 'close only when the button is off-screen');
    const scrollHandler = menu.slice(menu.indexOf('const onScroll'), menu.indexOf("document.addEventListener('mousedown'"));
    assert.ok(!scrollHandler.includes('setOpen(false)'), 'a scroll alone (e.g. the post-run smooth scroll) must never dismiss the menu');
  });
});
