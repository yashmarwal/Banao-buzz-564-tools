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
