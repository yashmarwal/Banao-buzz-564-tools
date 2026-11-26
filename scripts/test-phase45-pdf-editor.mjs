/**
 * Phase 45: the PDF editor's core. Moving, resizing and turning things on a page, undo and redo, finding text, and above
 * all the saved file: edits land exactly where they were placed (also on turned and cropped pages), opacity and
 * highlighting are real PDF effects, repeated and tiled elements appear where they should, and a page with a blacked-out
 * area keeps no text underneath it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(root, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(import.meta.url, { interopDefault: true });
const { PDFDocument, StandardFonts, degrees, PDFRawStream, decodePDFRawStream, PDFName } = require(path.resolve(root, 'node_modules/.pnpm/node_modules/pdf-lib'));
const dir = (f) => path.resolve(root, 'packages/tool-engines/src/pdf-editor', f);
const T = jiti(dir('types.ts'));
const G = jiti(dir('geometry.ts'));
const H = jiti(dir('history.ts'));
const F = jiti(dir('text-find.ts'));
const X = jiti(dir('export.ts'));

const near = (a, b, tol = 0.6, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} expected ${b}, got ${a}`);
const base = { id: 'a', page: 0, x: 100, y: 100, w: 80, h: 40, rotation: 0, opacity: 1 };
const text = (over = {}) => ({ ...base, kind: 'text', text: 'Hello', font: 'Helvetica', bold: false, italic: false, size: 20, color: '#112233', align: 'left', ...over });

/* ------------------------------------------------------------------------------------------------ geometry */
describe('Phase 45 — geometry', () => {
  it('hit testing follows the turn: a point inside the turned box hits, one inside the unturned box but outside the turned one does not', () => {
    const el = { ...base, kind: 'redact', fill: '#000', x: 100, y: 100, w: 100, h: 20, rotation: 90 }; // turned upright about (150, 110)
    assert.equal(G.hitTest(el, { x: 150, y: 70 }), true); // top of the upright bar
    assert.equal(G.hitTest(el, { x: 190, y: 110 }), false); // right end of the unturned box, now empty
  });

  it('a corner drag keeps the opposite corner fixed, also on a turned element', () => {
    const el = { ...base, kind: 'redact', fill: '#000', x: 100, y: 100, w: 100, h: 60, rotation: 30 };
    const before = G.handlePositions(el);
    const target = { x: before.se.x + 25, y: before.se.y + 10 };
    const next = { ...el, ...G.resizeFromHandle(el, 'se', target, false) };
    const after = G.handlePositions(next);
    near(after.nw.x, before.nw.x, 0.01, 'anchor x');
    near(after.nw.y, before.nw.y, 0.01, 'anchor y');
    near(after.se.x, target.x, 0.01, 'dragged x');
    near(after.se.y, target.y, 0.01, 'dragged y');
  });

  it('keeping proportions holds the ratio, and nothing can shrink below the minimum', () => {
    const el = { ...base, kind: 'redact', fill: '#000', w: 200, h: 100 };
    const r = G.resizeFromHandle(el, 'se', { x: el.x + 400, y: el.y + 100 }, true);
    near(r.w / r.h, 2, 0.001, 'ratio');
    const tiny = G.resizeFromHandle(el, 'se', { x: el.x - 50, y: el.y - 50 }, false);
    assert.ok(tiny.w >= T.MIN_SIZE && tiny.h >= T.MIN_SIZE);
  });

  it('turning toward a point, with snapping to steps', () => {
    const el = { ...base, kind: 'redact', fill: '#000', x: 100, y: 100, w: 100, h: 100 }; // centre (150, 150)
    near(G.rotationToward(el, { x: 150, y: 50 }), 0, 0.01); // straight above: no turn
    near(G.rotationToward(el, { x: 250, y: 150 }), 90, 0.01);
    near(G.rotationToward(el, { x: 150, y: 250 }), 180, 0.01);
    near(G.rotationToward(el, { x: 250, y: 60 }, 15), 45, 0.01); // snapped
  });

  it('handles are found under a point, rotate first; the centre is not a handle', () => {
    const el = { ...base, kind: 'redact', fill: '#000', x: 100, y: 100, w: 100, h: 60 };
    const pos = G.handlePositions(el);
    assert.equal(G.handleAt(el, pos.rotate, 8), 'rotate');
    assert.equal(G.handleAt(el, { x: pos.se.x + 2, y: pos.se.y - 2 }, 8), 'se');
    assert.equal(G.handleAt(el, { x: 150, y: 130 }, 8), null);
  });

  it('dragging cannot lose an element off the page, and it snaps to the page centre', () => {
    const page = { width: 600, height: 800 };
    const lost = G.keepOnPage({ x: 5000, y: -5000, w: 100, h: 50 }, page, 12);
    assert.ok(lost.x <= 600 - 12 && lost.y >= 12 - 50);
    const snapped = G.snapToPage({ x: 252, y: 100, w: 100, h: 50 }, page, 5);
    assert.deepEqual([snapped.x, snapped.guideX, snapped.guideY], [250, true, false]);
  });

  it('page lists: "1,3,5-7" is understood, a bad list is refused, and repeats follow it', () => {
    assert.deepEqual(T.parsePageList('1, 3,5-7', 8), [1, 3, 5, 6, 7]);
    for (const bad of ['0', '9', '3-2', 'a', '1,,x']) assert.equal(T.parsePageList(bad, 8), null, bad);
    const el = text({ page: 1, repeat: { pages: 'custom', custom: '1,4' } });
    assert.deepEqual([0, 1, 2, 3].map((p) => T.appearsOnPage(el, p, 5)), [true, true, false, true]);
    assert.equal(T.appearsOnPage({ ...el, repeat: undefined }, 3, 5), false);
    assert.equal(T.appearsOnPage(text({ page: 2, repeat: { pages: 'all' } }), 4, 5), true);
  });
});

/* ------------------------------------------------------------------------------------------------ history */
describe('Phase 45 — undo, redo and list operations', () => {
  it('undo and redo walk back and forward; a new change after an undo drops the redo', () => {
    const h = new H.History([]);
    h.push([1]); h.push([1, 2]); h.push([1, 2, 3]);
    assert.deepEqual(h.undo(), [1, 2]);
    assert.deepEqual(h.undo(), [1]);
    assert.deepEqual(h.redo(), [1, 2]);
    h.push([9]);
    assert.equal(h.canRedo, false);
    assert.deepEqual(h.undo(), [1, 2]);
  });

  it('a gesture (many small moves) is one undo step, and a gesture that changed nothing is none', () => {
    const start = [text()];
    const h = new H.History(start);
    h.replace([text({ x: 110 })]); h.replace([text({ x: 140 })]); h.replace([text({ x: 190 })]);
    h.commit(start);
    assert.equal(h.undo(), start);
    assert.equal(h.canUndo, false);
    const h2 = new H.History(start);
    h2.commit(start);
    assert.equal(h2.canUndo, false);
  });

  it('the history is capped', () => {
    const h = new H.History(0, 5);
    for (let i = 1; i <= 20; i += 1) h.push(i);
    let steps = 0;
    while (h.canUndo) { h.undo(); steps += 1; }
    assert.equal(steps, 5);
  });

  it('add, update, remove, duplicate, reorder and nudge', () => {
    let list = [text({ id: 'a' }), text({ id: 'b' }), text({ id: 'c' })];
    assert.deepEqual(H.reorderElement(list, 'a', 'front').map((e) => e.id), ['b', 'c', 'a']);
    assert.deepEqual(H.reorderElement(list, 'c', 'back').map((e) => e.id), ['c', 'a', 'b']);
    assert.deepEqual(H.reorderElement(list, 'b', 'forward').map((e) => e.id), ['a', 'c', 'b']);
    assert.equal(H.reorderElement(list, 'c', 'front'), list, 'already on top: nothing changes');
    const dup = H.duplicateElement(list, 'a');
    assert.equal(dup.list.length, 4);
    assert.notEqual(dup.copy.id, 'a');
    assert.equal(dup.copy.x, 114);
    list = H.nudgeElement(list, 'a', 5, -3);
    assert.deepEqual([list[0].x, list[0].y], [105, 97]);
    assert.equal(H.nudgeElement([text({ id: 'z', locked: true })], 'z', 5, 5)[0].x, 100, 'a locked element does not move');
    assert.equal(H.removeElement(list, 'b').length, 2);
    assert.equal(H.updateElement(list, 'c', { opacity: 0.3 })[2].opacity, 0.3);
  });
});

/* ------------------------------------------------------------------------------------------------ find text */
describe('Phase 45 — find text', () => {
  const runs = [
    { text: 'Account 4455 and account 9999', x: 50, y: 100, width: 290, height: 10 },
    { text: 'nothing here', x: 50, y: 130, width: 120, height: 10 }
  ];
  it('finds every match, ignoring capitals, with a box over the word', () => {
    const boxes = F.findTextBoxes(runs, 'ACCOUNT');
    assert.equal(boxes.length, 2);
    near(boxes[0].x, 50 - 0.5, 0.01);
    near(boxes[1].x, 50 + 17 * 10 - 0.5, 0.01, 'the second match starts after 17 characters (10pt each)');
    assert.ok(boxes[0].w > 60 && boxes[0].h > 10);
    assert.deepEqual(F.findTextBoxes(runs, '9999').map((b) => b.text), ['9999']);
    assert.deepEqual(F.findTextBoxes(runs, 'zzz'), []);
    assert.deepEqual(F.findTextBoxes(runs, '   '), []);
  });
});

/* ------------------------------------------------------------------------------------------------ the saved file */
async function samplePdf({ pages = 2, rotate = 0, crop = null, withText = true } = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i += 1) {
    const p = doc.addPage([400, 600]);
    if (withText) p.drawText(`Secret page ${i + 1} code 8841`, { x: 60, y: 500, size: 18, font });
    if (rotate) p.setRotation(degrees(rotate));
    if (crop) p.setCropBox(crop.x, crop.y, crop.width, crop.height);
  }
  return doc.save();
}
const legacy = async () => import(pathToUrl(path.resolve(root, 'node_modules/.pnpm/pdfjs-dist@4.10.38/node_modules/pdfjs-dist/legacy/build/pdf.mjs')));
const pathToUrl = (p) => new URL(`file:///${p.replace(/\\/g, '/')}`).href;
async function read(bytes) {
  const pdfjs = await legacy();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: false, disableFontFace: true }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const runs = content.items.filter((it) => it.str.trim() !== '').map((it) => {
      const [vx, vy] = viewport.convertToViewportPoint(it.transform[4], it.transform[5]);
      return { text: it.str, x: vx, y: vy, size: Math.hypot(it.transform[0], it.transform[1]) };
    });
    pages.push({ width: viewport.width, height: viewport.height, runs, text: runs.map((r) => r.text).join(' ') });
  }
  await doc.destroy();
  return pages;
}
function streamsOf(bytes) {
  return PDFDocument.load(bytes).then((doc) => {
    const out = [];
    for (const [, o] of doc.context.enumerateIndirectObjects()) {
      if (o instanceof PDFRawStream) out.push(`${o.dict}\n${Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')}`);
      else out.push(String(o));
    }
    return out.join('\n');
  });
}
// a 1x1 transparent PNG
const PNG1 = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'));
const PNG_URL = `data:image/png;base64,${Buffer.from(PNG1).toString('base64')}`;

describe('Phase 45 — the saved PDF', () => {
  it('added text lands exactly where it was placed, in the right size and with the right words', async () => {
    const out = await X.applyEdits(await samplePdf(), [text({ x: 100, y: 200, w: 120, h: 24, size: 20, text: 'Approved' })]);
    const [p1, p2] = await read(out);
    const run = p1.runs.find((r) => r.text === 'Approved');
    assert.ok(run, 'the text is in the file as real text');
    near(run.x, 100, 0.8, 'left edge');
    near(run.y, 200 + 20 * X.BASELINE, 0.8, 'baseline');
    near(run.size, 20, 0.2, 'size');
    assert.ok(!p2.text.includes('Approved'), 'only on its own page');
    assert.ok(p1.text.includes('Secret page 1'), 'the original text is still there');
  });

  it('the same placement is exact on turned pages (90, 180, 270) and on a page with a cropped view', async () => {
    for (const rotate of [90, 180, 270]) {
      const out = await X.applyEdits(await samplePdf({ pages: 1, rotate }), [text({ x: 70, y: 150, w: 100, h: 24, size: 20, text: 'Marker', rotation: 0 })]);
      const [p] = await read(out);
      const run = p.runs.find((r) => r.text === 'Marker');
      assert.ok(run, `turned ${rotate}`);
      near(run.x, 70, 1, `x at ${rotate}`);
      near(run.y, 150 + 20 * X.BASELINE, 1, `y at ${rotate}`);
    }
    const cropped = await X.applyEdits(await samplePdf({ pages: 1, crop: { x: 40, y: 80, width: 300, height: 400 } }), [text({ x: 50, y: 60, w: 100, h: 24, size: 20, text: 'Crop' })]);
    const [c] = await read(cropped);
    const run = c.runs.find((r) => r.text === 'Crop');
    near(run.x, 50, 1, 'cropped x');
    near(run.y, 60 + 20 * X.BASELINE, 1, 'cropped y');
  });

  it('opacity and the highlighter are real PDF effects (transparency, and multiply blending)', async () => {
    const mark = { ...base, kind: 'mark', style: 'highlight', color: '#ffe600', opacity: 0.35, thickness: 2, x: 60, y: 80, w: 200, h: 24 };
    const out = await X.applyEdits(await samplePdf({ pages: 1 }), [mark, text({ opacity: 0.4, text: 'Faint' })]);
    const raw = await streamsOf(out);
    assert.match(raw, /\/BM\s*\/Multiply/);
    assert.match(raw, /\/ca\s+0\.35\b/);
    assert.match(raw, /\/ca\s+0\.4\b/);
  });

  it('underline and strike-through draw a line of the chosen thickness, not a filled box', async () => {
    const make = (style) => ({ ...base, kind: 'mark', style, color: '#ff0000', opacity: 1, thickness: 2, x: 60, y: 80, w: 200, h: 24 });
    const a = await streamsOf(await X.applyEdits(await samplePdf({ pages: 1 }), [make('underline')]));
    const b = await streamsOf(await X.applyEdits(await samplePdf({ pages: 1 }), [make('strike')]));
    for (const raw of [a, b]) assert.match(raw, /0 2 l\s+200 2 l/, 'a bar 200 wide and 2 thick'); // pdf-lib draws it as a path
    assert.match(a, /1 0 0 1 60 496 cm/, 'the underline sits on the bottom edge of the box');
    assert.match(b, /1 0 0 1 60 507 cm/, 'the strike-through sits through the middle');
  });

  it('a picture is placed with its size and opacity', async () => {
    const img = { ...base, kind: 'image', src: PNG_URL, mime: 'image/png', aspect: 2, lockAspect: true, label: 'logo', x: 40, y: 40, w: 120, h: 60, opacity: 0.5 };
    const out = await X.applyEdits(await samplePdf({ pages: 1 }), [img]);
    const raw = await streamsOf(out);
    assert.match(raw, /\/Subtype\s*\/Image/);
    assert.match(raw, /\/ca\s+0\.5\b/);
    assert.match(raw, /\b120 0 0 60\b/); // drawn 120 x 60
  });

  it('a repeated element appears on every page, or only on the pages listed', async () => {
    const all = await X.applyEdits(await samplePdf({ pages: 4 }), [text({ text: 'DRAFT', page: 0, repeat: { pages: 'all' } })]);
    assert.deepEqual((await read(all)).map((p) => p.text.includes('DRAFT')), [true, true, true, true]);
    const some = await X.applyEdits(await samplePdf({ pages: 4 }), [text({ text: 'DRAFT', page: 1, repeat: { pages: 'custom', custom: '1,4' } })]);
    assert.deepEqual((await read(some)).map((p) => p.text.includes('DRAFT')), [true, true, false, true]);
  });

  it('a tiled element fills the page with copies', async () => {
    const out = await X.applyEdits(await samplePdf({ pages: 1, withText: false }), [text({ text: 'CONFIDENTIAL', x: 20, y: 30, w: 110, h: 24, size: 14, repeat: { pages: 'all', tile: true, gap: 60 } })]);
    const [p] = await read(out);
    const copies = p.runs.filter((r) => r.text === 'CONFIDENTIAL').length;
    assert.ok(copies >= 8, `expected a grid of copies, found ${copies}`);
    assert.ok(copies <= 400);
  });

  it('turned text is turned in the file (the baseline direction follows the turn)', async () => {
    const out = await X.applyEdits(await samplePdf({ pages: 1, withText: false }), [text({ text: 'Slanted', x: 100, y: 200, w: 120, h: 24, rotation: 45 })]);
    const raw = await streamsOf(out);
    assert.match(raw, /0\.7071\d* -?0\.7071\d* -?0\.7071\d* 0\.7071\d*/, 'a 45 degree text matrix');
  });

  it('letters the built-in font cannot print: refused without a way to draw them, and drawn as a picture when there is one', async () => {
    const hindi = text({ text: 'शर्मा', w: 80, h: 24 });
    await assert.rejects(async () => X.applyEdits(await samplePdf({ pages: 1 }), [hindi]), /cannot print|letters/i);
    let asked = 0;
    const out = await X.applyEdits(await samplePdf({ pages: 1 }), [hindi], { rasterText: async () => { asked += 1; return { png: PNG1 }; } });
    assert.equal(asked, 1);
    assert.match(await streamsOf(out), /\/Subtype\s*\/Image/);
  });

  it('a blacked-out page loses its text for good, other pages keep theirs, and the page keeps its size', async () => {
    const redact = { ...base, kind: 'redact', fill: '#000000', page: 0, x: 50, y: 80, w: 250, h: 30 };
    let sawPlaced = null;
    const out = await X.applyEdits(await samplePdf({ pages: 3 }), [redact], { flattenPage: async (i, placed) => { sawPlaced = { i, n: placed.length }; return { png: PNG1 }; } });
    assert.deepEqual(sawPlaced, { i: 0, n: 1 });
    const pages = await read(out);
    assert.equal(pages.length, 3);
    assert.equal(pages[0].text, '', 'no text left on the page that was blacked out');
    assert.ok(pages[1].text.includes('Secret page 2') && pages[2].text.includes('Secret page 3'));
    assert.deepEqual([pages[0].width, pages[0].height], [400, 600]);
    // Text is stored in the file as hex. The blacked-out page's words must be nowhere in the file's bytes, not just hidden from
    // the page list: an old page left behind as an unused object could still be dug out by anyone with the right tool.
    const raw = (await streamsOf(out)).toUpperCase();
    const hexOf = (t) => Buffer.from(t).toString('hex').toUpperCase();
    assert.equal(raw.includes(hexOf('Secret page 1')), false, 'the words of the blacked-out page are gone from the file');
    assert.ok(raw.includes(hexOf('Secret page 2')) && raw.includes(hexOf('Secret page 3')), 'the other pages keep their text');
    assert.equal(Buffer.from(out).toString('latin1').includes(hexOf('Secret page 1')), false);
  });

  it('a scanned page (a big picture) that is blacked out leaves no copy of that picture behind either', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 600]);
    const secret = await doc.embedPng(PNG1);
    page.drawImage(secret, { x: 0, y: 0, width: 400, height: 600 });
    const before = await doc.save();
    const imagesIn = async (bytes) => {
      const d = await PDFDocument.load(bytes);
      let n = 0;
      for (const [, o] of d.context.enumerateIndirectObjects()) if (o instanceof PDFRawStream && String(o.dict.get(PDFName.of('Subtype'))) === '/Image') n += 1;
      return n;
    };
    assert.equal(await imagesIn(before), 2, 'the scan, and its transparency layer (a PNG with transparency is stored as two image objects)');
    const redact = { ...base, kind: 'redact', fill: '#000', x: 10, y: 10, w: 100, h: 40 };
    const out = await X.applyEdits(before, [redact], { flattenPage: async () => ({ png: Uint8Array.from(Buffer.from(PNG_URL.split(',')[1], 'base64')) }) });
    // the same two objects, but now they are the flattened page's picture: the original scan is not left behind as a second copy
    assert.equal(await imagesIn(out), 2);
  });

  it('a turned page that is blacked out comes out upright at its displayed size', async () => {
    const redact = { ...base, kind: 'redact', fill: '#000', x: 10, y: 10, w: 50, h: 20 };
    const out = await X.applyEdits(await samplePdf({ pages: 1, rotate: 90 }), [redact], { flattenPage: async () => ({ png: PNG1 }) });
    const [p] = await read(out);
    assert.deepEqual([p.width, p.height], [600, 400]);
  });

  it('blacking out without a way to draw the page is refused, never faked with a loose black box', async () => {
    const redact = { ...base, kind: 'redact', fill: '#000' };
    await assert.rejects(async () => X.applyEdits(await samplePdf({ pages: 1 }), [redact]), /picture|browser/i);
  });

  it('an empty edit list gives back a valid PDF with the same pages', async () => {
    const out = await X.applyEdits(await samplePdf({ pages: 3 }), []);
    assert.equal((await read(out)).length, 3);
  });
});


/* ------------------------------------------------------------------------------------------------ engine and catalog */
const { runToolEngine } = jiti(path.resolve(root, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(root, 'packages/tool-engines/src/engines/definitions/index.ts'));
const registry = jiti(path.resolve(root, 'packages/tool-registry/src/index.ts'));
const OLD = ['pdf-e-signature-pad', 'pdf-add-text-watermark', 'pdf-add-image-logo-watermark', 'pdf-highlighter-underline-strikethrough', 'pdf-true-text-redactor'];

describe('Phase 45 — the editor as a tool', () => {
  it('the headless engine edits a PDF from a file and a list of edits', async () => {
    const bytes = await samplePdf({ pages: 2 });
    const res = await runToolEngine('pdf-editor', { edits: JSON.stringify([text({ text: 'Stamped' })]) }, { files: [{ name: 'a.pdf', bytes }] });
    assert.equal(res.success, true, res.error?.message);
    const out = Buffer.from(res.resultView.files[0].dataUrl.split(',')[1], 'base64');
    assert.ok((await read(out))[0].text.includes('Stamped'));
  });

  it('it asks for a PDF, refuses a list that is not a list, and sends black-out to the editor screen', async () => {
    const bytes = await samplePdf({ pages: 1 });
    const none = await runToolEngine('pdf-editor', { edits: '[]' }, {});
    assert.equal(none.success, false);
    assert.match(none.error.title, /PDF/i);
    const bad = await runToolEngine('pdf-editor', { edits: '{"a":1}' }, { files: [{ name: 'a.pdf', bytes }] });
    assert.equal(bad.success, false);
    const redact = await runToolEngine('pdf-editor', { edits: JSON.stringify([{ ...base, kind: 'redact', fill: '#000' }]) }, { files: [{ name: 'a.pdf', bytes }] });
    assert.equal(redact.success, false);
    assert.match(`${redact.error.title} ${redact.error.suggestion}`, /editor/i);
  });

  it('the five single-purpose tools are gone from the catalog and the engines, and the editor is there', () => {
    const slugs = new Set(registry.ALL_TOOLS.map((t) => t.slug));
    for (const old of OLD) {
      assert.ok(!slugs.has(old), `${old} should be gone`);
      assert.equal(registry.READY_TOOLS.some((t) => t.slug === old), false);
    }
    assert.ok(registry.READY_TOOLS.some((t) => t.slug === 'pdf-editor'));
    return Promise.all(OLD.map(async (old) => {
      const res = await runToolEngine(old, {}, {});
      assert.equal(res.success, false, `${old} must not run any more`);
    }));
  });

  it('every old address is redirected for good to the editor, so links and search results do not break', async () => {
    const config = require(path.resolve(root, 'apps/web/next.config.js'));
    const redirects = await config.redirects();
    for (const old of OLD) {
      const r = redirects.find((x) => x.source === `/tool/${old}`);
      assert.ok(r, `${old} has a redirect`);
      assert.equal(r.destination, '/tool/pdf-editor');
      assert.equal(r.permanent, true);
    }
  });

  it('people who search for what the old tools did find the editor first', () => {
    for (const q of ['sign pdf', 'redact', 'highlight', 'edit pdf', 'logo']) {
      const top = registry.searchToolsSmart(q)[0]?.tool.slug;
      assert.equal(top, 'pdf-editor', `"${q}" gave ${top}`);
    }
    // bare words that also name a neighbour (the image watermark remover, the email signature maker): the editor is in the top two
    for (const q of ['watermark', 'signature']) {
      const topTwo = registry.searchToolsSmart(q).slice(0, 2).map((r) => r.tool.slug);
      assert.ok(topTwo.includes('pdf-editor'), `"${q}" gave ${topTwo}`);
    }
    assert.equal(registry.searchToolsSmart('pdf watermark')[0]?.tool.slug, 'pdf-editor');
  });

  it('it is in the Most-searched list slot the old signature tool had, so the list is still full', () => {
    assert.ok(registry.READY_TOOLS.some((t) => t.slug === 'pdf-editor'));
    const have = new Set(registry.READY_TOOLS.map((t) => t.slug));
    assert.equal(registry.MOST_SEARCHED_SLUGS.filter((s) => have.has(s)).length, registry.MOST_SEARCHED_SLUGS.length, 'every most-searched slug exists');
  });
});
