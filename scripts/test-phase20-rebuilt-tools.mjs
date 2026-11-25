/**
 * Phase 20: the five tools that were hidden for being fake are rebuilt for real: GIF maker, PDF to PowerPoint,
 * bulk image converter, watermark eraser, logo watermark. The format writers are pure, so they are tested here
 * against independent readers (an unzip, a GIF decoder). The in-browser flows are tested in tests/rebuilt-tools.spec.ts.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const core = (name) => jiti(path.resolve(rootDir, `packages/tool-engines/src/core/${name}.ts`));

// ---------------------------------------------------------------- independent readers
/** Reads a ZIP the way any unzip tool does: end-of-directory record, central directory, then each entry. */
function readZip(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  assert.ok(eocd >= 0, 'no end-of-central-directory record');
  const count = dv.getUint16(eocd + 10, true);
  let at = dv.getUint32(eocd + 16, true);
  const out = {};
  for (let n = 0; n < count; n++) {
    assert.equal(dv.getUint32(at, true), 0x02014b50, 'bad central directory entry');
    const method = dv.getUint16(at + 10, true);
    const crc = dv.getUint32(at + 16, true);
    const size = dv.getUint32(at + 24, true);
    const nameLen = dv.getUint16(at + 28, true);
    const extraLen = dv.getUint16(at + 30, true);
    const commentLen = dv.getUint16(at + 32, true);
    const local = dv.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    assert.equal(dv.getUint32(local, true), 0x04034b50, 'bad local header');
    const lNameLen = dv.getUint16(local + 26, true);
    const lExtraLen = dv.getUint16(local + 28, true);
    const start = local + 30 + lNameLen + lExtraLen;
    assert.equal(method, 0, 'stored entries only');
    const data = bytes.subarray(start, start + size);
    out[name] = { data, crc };
    at += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** A GIF decoder: header, loop extension, frames with their own palettes and delays, LZW decoded. */
function decodeGif(bytes) {
  const s = (a, b) => String.fromCharCode(...bytes.subarray(a, b));
  assert.equal(s(0, 6), 'GIF89a');
  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  const flags = bytes[10];
  let p = 13;
  let globalTable = null;
  if (flags & 0x80) {
    const size = 3 * (1 << ((flags & 7) + 1));
    globalTable = bytes.subarray(p, p + size);
    p += size;
  }
  let loop = null;
  const frames = [];
  let delay = 0;
  let transparent = -1;
  for (;;) {
    const b = bytes[p++];
    if (b === 0x3b) break;
    if (b === 0x21) {
      const label = bytes[p++];
      if (label === 0xf9) {
        p++; // block size 4
        const f = bytes[p];
        delay = (bytes[p + 1] | (bytes[p + 2] << 8)) * 10;
        transparent = f & 1 ? bytes[p + 3] : -1;
        p += 4;
        p++; // terminator
      } else {
        const id = label === 0xff ? s(p + 1, p + 12) : '';
        let blockStart = p;
        let len;
        while ((len = bytes[p++]) !== 0) {
          if (label === 0xff && id === 'NETSCAPE2.0' && p - 1 !== blockStart && bytes[p] === 1) loop = bytes[p + 1] | (bytes[p + 2] << 8);
          p += len;
        }
      }
      continue;
    }
    assert.equal(b, 0x2c, `unexpected block 0x${b.toString(16)}`);
    const left = bytes[p] | (bytes[p + 1] << 8);
    const top = bytes[p + 2] | (bytes[p + 3] << 8);
    const w = bytes[p + 4] | (bytes[p + 5] << 8);
    const h = bytes[p + 6] | (bytes[p + 7] << 8);
    const lf = bytes[p + 8];
    p += 9;
    let table = globalTable;
    if (lf & 0x80) {
      const size = 3 * (1 << ((lf & 7) + 1));
      table = bytes.subarray(p, p + size);
      p += size;
    }
    const minCode = bytes[p++];
    const data = [];
    let len;
    while ((len = bytes[p++]) !== 0) {
      for (let i = 0; i < len; i++) data.push(bytes[p + i]);
      p += len;
    }
    // LZW decode
    const clear = 1 << minCode, eoi = clear + 1;
    let codeSize = minCode + 1;
    let dict = [];
    const reset = () => { dict = []; for (let i = 0; i < clear; i++) dict.push([i]); dict.push(null, null); codeSize = minCode + 1; };
    reset();
    const indices = [];
    let bitPos = 0, prev = null;
    const readCode = () => { let v = 0; for (let i = 0; i < codeSize; i++) { v |= ((data[bitPos >> 3] >> (bitPos & 7)) & 1) << i; bitPos++; } return v; };
    while (bitPos + codeSize <= data.length * 8) {
      const code = readCode();
      if (code === clear) { reset(); prev = null; continue; }
      if (code === eoi) break;
      let entry;
      if (code < dict.length && dict[code]) entry = dict[code];
      else if (prev) entry = [...prev, prev[0]];
      else throw new Error('bad LZW stream');
      indices.push(...entry);
      if (prev) dict.push([...prev, entry[0]]);
      prev = entry;
      if (dict.length === (1 << codeSize) && codeSize < 12) codeSize++;
    }
    const rgba = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const idx = indices[i];
      rgba[i * 4] = table[idx * 3]; rgba[i * 4 + 1] = table[idx * 3 + 1]; rgba[i * 4 + 2] = table[idx * 3 + 2];
      rgba[i * 4 + 3] = idx === transparent ? 0 : 255;
    }
    frames.push({ left, top, w, h, delay, rgba, indexCount: indices.length });
  }
  return { width, height, loop, frames };
}

const solid = (w, h, [r, g, b]) => {
  const a = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { a[i * 4] = r; a[i * 4 + 1] = g; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
  return a;
};

// ---------------------------------------------------------------- ZIP
describe('Phase 20 — ZIP writer', () => {
  const { createZip, crc32 } = core('zip');

  it('crc32 matches the published check value', () => {
    assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
    assert.equal(crc32(new Uint8Array(0)), 0);
  });

  it('writes a ZIP that a standard reader opens: names, contents and checksums all match', () => {
    const files = [
      { name: 'a.txt', data: new TextEncoder().encode('hello') },
      { name: 'folder/b.bin', data: new Uint8Array([0, 1, 2, 3, 255]) },
      { name: 'ünï.txt', data: new TextEncoder().encode('unicode name') },
      { name: 'empty', data: new Uint8Array(0) }
    ];
    const zip = readZip(createZip(files));
    assert.deepEqual(Object.keys(zip), ['a.txt', 'folder/b.bin', 'ünï.txt', 'empty']);
    for (const f of files) {
      assert.deepEqual(Array.from(zip[f.name].data), Array.from(f.data));
      assert.equal(zip[f.name].crc, crc32(f.data));
    }
  });

  it('keeps large files intact', () => {
    const big = new Uint8Array(300000).map((_, i) => (i * 7) & 255);
    const zip = readZip(createZip([{ name: 'big.bin', data: big }]));
    assert.equal(zip['big.bin'].data.length, 300000);
    assert.equal(zip['big.bin'].crc, crc32(big));
  });

  it('a repeated name gets a number instead of overwriting the first', () => {
    const zip = readZip(createZip([{ name: 'x.png', data: new Uint8Array([1]) }, { name: 'x.png', data: new Uint8Array([2]) }]));
    assert.deepEqual(Object.keys(zip), ['x.png', 'x (2).png']);
    assert.equal(zip['x (2).png'].data[0], 2);
  });
});

// ---------------------------------------------------------------- GIF
describe('Phase 20 — GIF encoder', () => {
  const { encodeGif, quantize } = core('gif');

  it('a two-frame animation decodes back exactly: size, delay, loop and every pixel', () => {
    const red = solid(5, 3, [255, 0, 0]);
    const blue = solid(5, 3, [0, 0, 255]);
    blue.set([0, 255, 0, 255], 4); // one green pixel in the second frame
    const gif = decodeGif(encodeGif([{ rgba: red }, { rgba: blue }], 5, 3, { delayMs: 200, loop: 0 }));
    assert.equal(gif.width, 5);
    assert.equal(gif.height, 3);
    assert.equal(gif.loop, 0, 'loops forever');
    assert.equal(gif.frames.length, 2);
    assert.deepEqual(gif.frames.map((f) => f.delay), [200, 200]);
    assert.deepEqual(Array.from(gif.frames[0].rgba.subarray(0, 4)), [255, 0, 0, 255]);
    assert.deepEqual(Array.from(gif.frames[1].rgba.subarray(0, 4)), [0, 0, 255, 255]);
    assert.deepEqual(Array.from(gif.frames[1].rgba.subarray(4, 8)), [0, 255, 0, 255]);
    for (const f of gif.frames) assert.equal(f.indexCount, 15);
  });

  it('a frame with many colours is reduced to at most 256 and stays close to the original', () => {
    const w = 40, h = 30;
    const photo = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      photo[i] = x * 6; photo[i + 1] = y * 8; photo[i + 2] = (x + y) * 3; photo[i + 3] = 255;
    }
    const gif = decodeGif(encodeGif([{ rgba: photo }], w, h, { delayMs: 100 }));
    let worst = 0;
    for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(gif.frames[0].rgba[i * 4 + c] - photo[i * 4 + c]));
    assert.ok(worst <= 40, `colours drifted too far (${worst})`);
  });

  it('quantize returns a palette of at most 256 colours and one index per pixel', () => {
    const w = 64, h = 64;
    const noise = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { noise[i * 4] = (i * 37) & 255; noise[i * 4 + 1] = (i * 91) & 255; noise[i * 4 + 2] = (i * 13) & 255; noise[i * 4 + 3] = 255; }
    const q = quantize(noise);
    assert.ok(q.palette.length / 3 <= 256);
    assert.equal(q.indices.length, w * h);
    assert.ok(Math.max(...q.indices) < q.palette.length / 3);
  });

  it('transparent pixels are flattened onto white, never left as black', () => {
    const clear = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 0]);
    const gif = decodeGif(encodeGif([{ rgba: clear }], 2, 1, { delayMs: 100 }));
    assert.deepEqual(Array.from(gif.frames[0].rgba.subarray(0, 3)), [255, 255, 255]);
  });

  it('plays once when asked, and long runs of one colour survive the compression (code-table reset)', () => {
    const w = 200, h = 200;
    const gif = decodeGif(encodeGif([{ rgba: solid(w, h, [10, 20, 30]) }], w, h, { delayMs: 50, loop: 1 }));
    assert.equal(gif.loop, 1);
    assert.equal(gif.frames[0].indexCount, w * h);
    assert.deepEqual(Array.from(gif.frames[0].rgba.subarray(w * h * 4 - 4, w * h * 4 - 1)), [10, 20, 30]);
  });

  it('rejects an empty animation or mismatched frame data', () => {
    assert.throws(() => encodeGif([], 4, 4, { delayMs: 100 }), /at least one frame/i);
    assert.throws(() => encodeGif([{ rgba: new Uint8ClampedArray(3) }], 4, 4, { delayMs: 100 }), /size/i);
  });
});

// ---------------------------------------------------------------- fill
describe('Phase 20 — watermark fill (inpainting)', () => {
  const { inpaintRect } = core('inpaint');
  const gradient = (w, h) => {
    const a = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      a[i] = 40 + x * 2; a[i + 1] = 60 + y * 3; a[i + 2] = 120; a[i + 3] = 255;
    }
    return a;
  };

  it('rebuilds a stamped rectangle from its surroundings: close to the clean image, far from the stamp', () => {
    const w = 80, h = 60;
    const clean = gradient(w, h);
    const stamped = new Uint8ClampedArray(clean);
    const rect = { x: 50, y: 40, w: 24, h: 14 };
    for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) {
      const i = (y * w + x) * 4;
      stamped[i] = 255; stamped[i + 1] = 255; stamped[i + 2] = 255; // a white "watermark"
    }
    inpaintRect(stamped, w, h, rect, { noise: false });
    let err = 0, n = 0, stampErr = 0;
    for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) { err += Math.abs(stamped[i + c] - clean[i + c]); stampErr += Math.abs(255 - clean[i + c]); n++; }
    }
    assert.ok(err / n < 4, `average error ${(err / n).toFixed(2)}`);
    assert.ok(err < stampErr / 20, 'the stamp is gone, not just dimmed');
  });

  it('only touches the rectangle', () => {
    const w = 30, h = 30;
    const img = gradient(w, h);
    const before = new Uint8ClampedArray(img);
    inpaintRect(img, w, h, { x: 10, y: 10, w: 8, h: 8 }, { noise: false });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x >= 10 && x < 18 && y >= 10 && y < 18) continue;
      const i = (y * w + x) * 4;
      assert.deepEqual(Array.from(img.subarray(i, i + 4)), Array.from(before.subarray(i, i + 4)));
    }
  });

  it('works in a corner and along an edge (only some sides have surroundings)', () => {
    const w = 40, h = 40;
    for (const rect of [{ x: 30, y: 30, w: 10, h: 10 }, { x: 0, y: 0, w: 10, h: 10 }, { x: 15, y: 30, w: 10, h: 10 }]) {
      const clean = gradient(w, h);
      const img = new Uint8ClampedArray(clean);
      for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) img.set([255, 255, 255, 255], (y * w + x) * 4);
      inpaintRect(img, w, h, rect, { noise: false });
      let err = 0;
      for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) for (let c = 0; c < 3; c++) err += Math.abs(img[(y * w + x) * 4 + c] - clean[(y * w + x) * 4 + c]);
      // the side that is off the picture is estimated by carrying on the trend of the opposite side, not by going flat
      assert.ok(err / (rect.w * rect.h * 3) < 3, `${JSON.stringify(rect)} error ${(err / (rect.w * rect.h * 3)).toFixed(2)}`);
    }
  });

  it('a region covering the whole image, or lying outside it, never crashes or reads out of bounds', () => {
    const w = 10, h = 10;
    const img = gradient(w, h);
    assert.doesNotThrow(() => inpaintRect(img, w, h, { x: 0, y: 0, w, h }, { noise: false }));
    assert.doesNotThrow(() => inpaintRect(img, w, h, { x: 50, y: 50, w: 5, h: 5 }, { noise: false }));
    assert.doesNotThrow(() => inpaintRect(img, w, h, { x: -5, y: -5, w: 8, h: 8 }, { noise: false }));
  });

  it('adds matching grain by default so the fill does not look like a smooth blob, but stays deterministic', () => {
    const w = 60, h = 40;
    const make = () => {
      const a = gradient(w, h);
      for (let i = 0; i < w * h; i++) { const n = ((i * 2654435761) >>> 0) % 9 - 4; a[i * 4] += n; }
      return a;
    };
    const a = make(), b = make();
    inpaintRect(a, w, h, { x: 20, y: 10, w: 20, h: 20 });
    inpaintRect(b, w, h, { x: 20, y: 10, w: 20, h: 20 });
    assert.deepEqual(Array.from(a), Array.from(b));
  });
});

// ---------------------------------------------------------------- PPTX
describe('Phase 20 — PowerPoint writer', () => {
  const { createPptx } = core('pptx');
  const text = (z, name) => new TextDecoder().decode(z[name].data);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

  it('has every part PowerPoint needs, and every relationship points at a part that exists', () => {
    const z = readZip(createPptx([{ title: 'Page 1', paragraphs: ['Hello'] }, { title: 'Page 2', paragraphs: ['World'] }], { widescreen: true }));
    for (const part of ['[Content_Types].xml', '_rels/.rels', 'ppt/presentation.xml', 'ppt/_rels/presentation.xml.rels', 'ppt/slideMasters/slideMaster1.xml',
      'ppt/slideMasters/_rels/slideMaster1.xml.rels', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', 'ppt/theme/theme1.xml',
      'ppt/slides/slide1.xml', 'ppt/slides/slide2.xml', 'ppt/slides/_rels/slide1.xml.rels', 'docProps/core.xml', 'docProps/app.xml']) {
      assert.ok(z[part], `missing part ${part}`);
    }
    // every Target in every .rels file resolves
    for (const rels of Object.keys(z).filter((n) => n.endsWith('.rels'))) {
      const base = rels.replace('_rels/', '').replace(/\.rels$/, '');
      const dir = base.includes('/') ? base.slice(0, base.lastIndexOf('/') + 1) : '';
      for (const m of text(z, rels).matchAll(/Target="([^"]+)"/g)) {
        const target = m[1].startsWith('/') ? m[1].slice(1) : path.posix.normalize(dir + m[1]);
        assert.ok(z[target], `${rels} points at missing ${target}`);
      }
    }
    // every part is declared in the content types
    const types = text(z, '[Content_Types].xml');
    for (const part of ['ppt/presentation.xml', 'ppt/slides/slide1.xml', 'ppt/slideMasters/slideMaster1.xml', 'ppt/theme/theme1.xml']) assert.ok(types.includes('/' + part), part);
  });

  it('slides carry their text as real, editable text, with special characters escaped', () => {
    const z = readZip(createPptx([{ title: 'Q&A <draft>', paragraphs: ['5 > 3 & "quoted"', 'second paragraph'] }], { widescreen: true }));
    const xml = text(z, 'ppt/slides/slide1.xml');
    assert.ok(xml.includes('Q&amp;A &lt;draft&gt;'));
    assert.ok(xml.includes('5 &gt; 3 &amp; &quot;quoted&quot;') || xml.includes('5 &gt; 3 &amp; "quoted"'));
    assert.ok(xml.includes('second paragraph'));
    assert.equal((xml.match(/<a:p>/g) || []).length >= 3, true, 'title + two paragraphs');
    assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(xml), 'no control characters');
  });

  it('a picture slide embeds the image and places it inside the slide', () => {
    const z = readZip(createPptx([{ image: jpeg, imageSize: { w: 1000, h: 500 } }], { widescreen: true }));
    assert.ok(z['ppt/media/image1.jpeg']);
    assert.deepEqual(Array.from(z['ppt/media/image1.jpeg'].data), Array.from(jpeg));
    assert.ok(text(z, 'ppt/slides/_rels/slide1.xml.rels').includes('../media/image1.jpeg'));
    assert.ok(text(z, '[Content_Types].xml').includes('Extension="jpeg"'));
    const xml = text(z, 'ppt/slides/slide1.xml');
    assert.ok(xml.includes('<p:pic>'));
    const ext = xml.match(/<p:pic>[\s\S]*?<a:ext cx="(\d+)" cy="(\d+)"\/>/);
    assert.ok(Number(ext[1]) <= 12192000 && Number(ext[2]) <= 6858000, 'the picture fits the slide');
    assert.ok(Math.abs(Number(ext[1]) / Number(ext[2]) - 2) < 0.01, 'and keeps its shape');
  });

  it('slide size follows the chosen shape', () => {
    const wide = text(readZip(createPptx([{ title: 'x' }], { widescreen: true })), 'ppt/presentation.xml');
    const classic = text(readZip(createPptx([{ title: 'x' }], { widescreen: false })), 'ppt/presentation.xml');
    assert.ok(wide.includes('cx="12192000"') && wide.includes('cy="6858000"'));
    assert.ok(classic.includes('cx="9144000"') && classic.includes('cy="6858000"'));
  });

  it('refuses to build an empty presentation', () => {
    assert.throws(() => createPptx([], { widescreen: true }), /at least one slide/i);
  });

  it('splits long page text across slides instead of cutting it off', () => {
    const { splitIntoSlides } = core('pptx');
    const long = Array.from({ length: 60 }, (_, i) => `Paragraph number ${i} with a fair amount of words in it to take up room on the slide.`);
    const slides = splitIntoSlides('Page 3', long);
    assert.ok(slides.length > 1);
    assert.equal(slides[0].title, 'Page 3');
    assert.match(slides[1].title, /Page 3 \(continued\)/);
    assert.deepEqual(slides.flatMap((s) => s.paragraphs), long, 'every paragraph is kept, in order');
    assert.equal(splitIntoSlides('Page 1', []).length, 1, 'an empty page still gets a slide');
  });
});

// ---------------------------------------------------------------- tool helpers
describe('Phase 20 — logo placement on turned pages', () => {
  const { placeLogo } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-rebuilt-tools.ts'));

  /** How a reader sees a point on a stored page that is turned clockwise for display. Derived on paper, independent of placeLogo. */
  const display = (crop, rot, x, y) => {
    const dx = x - crop.x, dy = y - crop.y;
    if (rot === 90) return { u: dy, v: crop.width - dx };
    if (rot === 180) return { u: crop.width - dx, v: crop.height - dy };
    if (rot === 270) return { u: crop.height - dy, v: dx };
    return { u: dx, v: dy };
  };

  for (const crop of [{ x: 0, y: 0, width: 400, height: 300 }, { x: 20, y: 30, width: 612, height: 792 }]) {
    for (const rot of [0, 90, 180, 270]) {
      for (const position of ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center']) {
        it(`${position} on a page turned ${rot} (page ${crop.width}x${crop.height} at ${crop.x},${crop.y}) lands there as the reader sees it, upright and undistorted`, () => {
          const spot = placeLogo(crop, rot, 0.5, 25, position);
          const t = (spot.rotate * Math.PI) / 180;
          const corners = [[0, 0], [spot.width, 0], [0, spot.height], [spot.width, spot.height]].map(([a, b]) => {
            const x = spot.x + a * Math.cos(t) - b * Math.sin(t);
            const y = spot.y + a * Math.sin(t) + b * Math.cos(t);
            return display(crop, rot, x, y);
          });
          const us = corners.map((c) => c.u), vs = corners.map((c) => c.v);
          const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
          const vw = rot % 180 ? crop.height : crop.width, vh = rot % 180 ? crop.width : crop.height;
          const eps = 1e-6;
          assert.ok(u0 >= -eps && v0 >= -eps && u1 <= vw + eps && v1 <= vh + eps, 'inside the displayed page');
          assert.ok(Math.abs(u1 - u0 - spot.width) < 1e-6 && Math.abs(v1 - v0 - spot.height) < 1e-6, 'upright: shown at its own width and height');
          const m = 0.04 * Math.min(vw, vh);
          if (position.endsWith('left')) assert.ok(Math.abs(u0 - m) < 1e-6, 'left margin');
          if (position.endsWith('right')) assert.ok(Math.abs(vw - u1 - m) < 1e-6, 'right margin');
          if (position.startsWith('top')) assert.ok(Math.abs(vh - v1 - m) < 1e-6, 'top margin');
          if (position.startsWith('bottom')) assert.ok(Math.abs(v0 - m) < 1e-6, 'bottom margin');
          if (position === 'center') assert.ok(Math.abs(u0 - (vw - u1)) < 1e-6 && Math.abs(v0 - (vh - v1)) < 1e-6, 'centred');
        });
      }
    }
  }

  it('a very tall logo is scaled down to fit the page instead of running off it', () => {
    const spot = placeLogo({ x: 0, y: 0, width: 400, height: 300 }, 0, 5, 50, 'center'); // 200 wide would be 1000 tall
    assert.ok(spot.height <= 300 * 0.9 + 1e-6);
    assert.ok(Math.abs(spot.height / spot.width - 5) < 1e-6, 'shape kept');
  });

  it('a page rotation that is not a clean multiple (or negative) is treated as the nearest quarter turn', () => {
    const a = placeLogo({ x: 0, y: 0, width: 400, height: 300 }, -90, 0.5, 20, 'bottom-right');
    const b = placeLogo({ x: 0, y: 0, width: 400, height: 300 }, 270, 0.5, 20, 'bottom-right');
    assert.deepEqual(a, b);
  });
});

describe('Phase 20 — tool inputs are cleaned before use', () => {
  const { toParagraphs } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-rebuilt-tools.ts'));
  const { normalizeRegions } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/image-rebuilt-tools.ts'));

  it('wrapped prose is joined into a paragraph; short lines (lists, headings) stay separate', () => {
    const prose = ['The quarterly results were stronger than we had expected at the', 'start of the year, driven mostly by growth in the northern region of', 'the business and by lower costs everywhere else.'];
    assert.deepEqual(toParagraphs(`Q3 Report\n\n${prose.join('\n')}\n\n- apples\n- pears`), [
      'Q3 Report',
      prose.join(' '),
      '- apples',
      '- pears'
    ]);
    assert.deepEqual(toParagraphs(''), []);
    assert.deepEqual(toParagraphs('   \n\n  '), []);
  });

  it('boxes are clamped to the picture, tiny or broken ones are dropped, and there are never more than eight', () => {
    assert.deepEqual(normalizeRegions(undefined), []);
    assert.deepEqual(normalizeRegions('nope'), []);
    const kept = normalizeRegions([{ x: 0.2, y: 0.3, w: 0.1, h: 0.1 }]);
    assert.equal(kept.length, 1);
    for (const [key, want] of Object.entries({ x: 0.2, y: 0.3, w: 0.1, h: 0.1 })) assert.ok(Math.abs(kept[0][key] - want) < 1e-9, key);
    const clamped = normalizeRegions([{ x: 0.9, y: 0.9, w: 0.5, h: 0.5 }, { x: -0.2, y: 0, w: 0.4, h: 0.1 }])
    assert.ok(Math.abs(clamped[0].w - 0.1) < 1e-9 && Math.abs(clamped[0].h - 0.1) < 1e-9, 'cut off at the picture edge');
    assert.ok(Math.abs(clamped[1].x) < 1e-9 && Math.abs(clamped[1].w - 0.2) < 1e-9, 'a box off the left edge keeps only the part on the picture');
    assert.deepEqual(normalizeRegions([{ x: 0.1, y: 0.1, w: 0.0001, h: 0.5 }, { x: 'a', y: 0, w: 1, h: 1 }, null, {}]), []);
    assert.equal(normalizeRegions(Array.from({ length: 20 }, (_, i) => ({ x: 0.01 * i, y: 0, w: 0.05, h: 0.05 }))).length, 8);
  });
});

describe('Phase 20 — an explained failure offers no Copy or Download', () => {
  const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
  it('the result card only shows Copy and Download for a result that worked', () => {
    const src = read('apps/web/components/tool/ResultPanel.tsx');
    assert.ok(src.includes("const succeeded = output !== null && !errorDetails && !(typeof output === 'object' && output?.error);"));
    assert.ok(src.includes('{!hideActions && succeeded && ('), 'the header buttons wait for success');
  });
});

describe('Phase 20 — an unreadable picture is an error, never a made-up image', () => {
  const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
  it('the shared image helper no longer hands back a placeholder when decoding fails', () => {
    const src = read('packages/tool-engines/src/core/image-canvas-helper.ts');
    assert.ok(!src.includes('#1e293b'), 'no dark placeholder canvas');
    assert.ok(!src.includes('new Uint8Array(100)'), 'no fake 100-byte result');
    assert.ok(src.includes('img.onerror = () => reject(unreadableImageError())'));
  });

  it('none of the rebuilt tools falls back to a sample document or a canned picture', () => {
    for (const f of ['image-rebuilt-tools.ts', 'pdf-rebuilt-tools.ts']) {
      const src = read(`packages/tool-engines/src/engines/definitions/${f}`);
      assert.ok(!/getSampleDoc|sample document|Sample Document/i.test(src), f);
    }
  });
});

describe('Phase 20 — nothing is pre-marked on a picture', () => {
  const { initialInputsFor } = jiti(path.resolve(rootDir, 'apps/web/lib/tool/session.ts'));
  const { getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
  jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

  it('a region field starts empty even when an example carries boxes', () => {
    const def = { inputs: [{ id: 'regions', type: 'region' }, { id: 'format', type: 'select', defaultValue: 'png' }], examples: [{ label: 'x', values: { regions: [{ x: 0, y: 0, w: 1, h: 1 }], format: 'jpg' } }] };
    const start = initialInputsFor(def, {}, 'USD');
    assert.equal(start.regions, '');
    assert.equal(start.format, 'jpg', 'other example values still apply');
  });

  it('the eraser opens with nothing marked', () => {
    const eraser = getToolDefinition('image-watermark-eraser');
    const start = initialInputsFor(eraser, {}, 'USD');
    assert.ok(!Array.isArray(start.regions) || start.regions.length === 0);
  });
});

describe('Phase 20 — the PowerPoint file is one real PowerPoint accepts', () => {
  const { createPptx } = core('pptx');
  const text = (z, name) => new TextDecoder().decode(z[name].data);
  const z = readZip(createPptx([{ title: 'T', paragraphs: ['x'] }], { widescreen: true }));

  it("the slide master's body placeholder is typed \"body\" (PowerPoint rejects the file without it; other readers do not notice)", () => {
    const master = text(z, 'ppt/slideMasters/slideMaster1.xml');
    assert.ok(master.includes('<p:ph type="title"/>'));
    assert.ok(master.includes('<p:ph type="body" idx="1"/>'));
    assert.ok(!master.includes('<p:ph idx="1"/>'), 'an untyped placeholder on the master');
  });

  it('slides and the layout reach the master placeholders by title and by index', () => {
    assert.ok(text(z, 'ppt/slideLayouts/slideLayout1.xml').includes('<p:ph idx="1"/>'));
    assert.ok(text(z, 'ppt/slides/slide1.xml').includes('<p:ph idx="1"/>'));
  });
});
