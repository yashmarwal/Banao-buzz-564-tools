/**
 * Phase 16: tool honesty audit. Every tool must do what its own page says.
 * Each test pins a real defect found by running the tools, not by reading them.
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

const { READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { runToolEngine } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));
const { redactionBand, hasJpegFrame } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-file-tools.ts'));

const run = async (slug, inputs) => {
  const res = await runToolEngine(slug, inputs);
  assert.equal(res.success, true, `${slug} failed: ${JSON.stringify(res.error || res).slice(0, 200)}`);
  return res.resultView;
};

describe('Phase 16 — cURL converter produces code that is actually valid', () => {
  const JSON_CMD = `curl -X POST "https://api.example.com/v1/users" \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer my_secret_token" \\\n  -d '{"name": "Alice", "role": "admin"}'`;
  const BODY = '"{\\"name\\": \\"Alice\\", \\"role\\": \\"admin\\"}"';
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

  it('JavaScript: the tool\'s own default example parses as JavaScript and carries the whole JSON body', async () => {
    const v = await run('curl-to-code-converter', { targetLanguage: 'javascript', curlCommand: JSON_CMD });
    const code = v.copyText;
    assert.doesNotThrow(() => new AsyncFunction(code), 'generated JavaScript must be syntactically valid');
    assert.ok(code.includes(`body: ${BODY}`), code);
    assert.ok(code.includes('"Authorization": "Bearer my_secret_token"'));
  });

  it('Python: the body is a complete string literal, not a truncated "{"', async () => {
    const code = (await run('curl-to-code-converter', { targetLanguage: 'python', curlCommand: JSON_CMD })).copyText;
    assert.ok(code.includes(`data = ${BODY}`), code);
    assert.ok(code.includes('data=data'));
    assert.ok(!/json=data/.test(code), 'a raw string body must be sent as data=, not json=');
  });

  it('Go: the request body is actually sent (it used to be dropped as nil)', async () => {
    const code = (await run('curl-to-code-converter', { targetLanguage: 'go', curlCommand: JSON_CMD })).copyText;
    assert.ok(code.includes(`strings.NewReader(${BODY})`), code);
    assert.ok(code.includes('"strings"'));
    assert.ok(!/NewRequest\("POST", "[^"]+", nil\)/.test(code));
  });

  it('form-style data (-d \'x=1\') is sent as the plain string it is', async () => {
    const v = await run('curl-to-code-converter', { targetLanguage: 'javascript', curlCommand: "curl -X POST https://a.com -d 'x=1&y=2'" });
    assert.doesNotThrow(() => new AsyncFunction(v.copyText));
    assert.ok(v.copyText.includes('body: "x=1&y=2"'), v.copyText);
  });

  it('repeated -d flags are joined with & like curl does, and double-quoted bodies with escapes survive', async () => {
    const a = (await run('curl-to-code-converter', { targetLanguage: 'javascript', curlCommand: 'curl https://a.com -d a=1 -d b=2' })).copyText;
    assert.ok(a.includes('body: "a=1&b=2"'), a);
    const b = (await run('curl-to-code-converter', { targetLanguage: 'javascript', curlCommand: 'curl https://a.com -d "{\\"k\\":1}"' })).copyText;
    assert.ok(b.includes('body: "{\\"k\\":1}"'), b);
  });

  it('a GET with no body sends none', async () => {
    const code = (await run('curl-to-code-converter', { targetLanguage: 'python', curlCommand: 'curl https://b.com/get' })).copyText;
    assert.ok(!code.includes('data='));
    assert.ok(code.includes('requests.get('));
  });
});

describe('Phase 16 — Mortgage tool delivers the year-by-year schedule it promises', () => {
  it('shows one row per year, ending at a zero balance, and the rows add up', async () => {
    const v = await run('mortgage-amortization-calculator', { principal: 300000, rate: 6.5, years: 30 });
    assert.equal(v.table.rows.length, 30);
    assert.deepEqual(v.table.headers, ['Year', 'Principal paid', 'Interest paid', 'Balance left']);
    assert.match(String(v.table.rows[29][3]), /0$/);
    const num = (s) => Number(String(s).replace(/[^\d]/g, ''));
    // year 1: 12 payments of 1,896.20 = 22,754 split into interest and principal
    assert.ok(Math.abs(num(v.table.rows[0][1]) + num(v.table.rows[0][2]) - 22754) <= 2);
  });
});

describe('Phase 16 — Permanent PDF Redactor really redacts', () => {
  it('bands: presets and a clamped custom band, measured from the top of the page', () => {
    assert.deepEqual(redactionBand('header'), { top: 0, height: 0.15 });
    assert.deepEqual(redactionBand('footer'), { top: 0.88, height: 0.12 });
    assert.deepEqual(redactionBand('middle'), { top: 0.4, height: 0.2 });
    assert.deepEqual(redactionBand('custom', 40, 10), { top: 0.4, height: 0.1 });
    const clamped = redactionBand('custom', 95, 50);
    assert.ok(clamped.top + clamped.height <= 1 + 1e-9, 'a custom band may not run off the page');
  });

  it('never "redacts" a made-up sample: with no file it asks for one', async () => {
    const res = await runToolEngine('pdf-true-text-redactor', { redactTarget: 'header' });
    assert.equal(res.success, false);
    assert.match(JSON.stringify(res.error || res), /PDF needed/);
  });

  it('is built from flattened page images, not a rectangle drawn over live text', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-file-tools.ts'), 'utf8');
    const body = src.slice(src.indexOf("id: 'pdf-true-text-redactor'"), src.indexOf('// 7. Images to PDF Converter'));
    assert.ok(body.includes('burn:'), 'black boxes must be burned into the page pixels');
    assert.ok(body.includes('rebuildPdfFromImages'), 'the output PDF must be rebuilt from images');
    assert.ok(body.includes('extractPdfText(finalBytes)'), 'the result must be verified by re-reading the new file');
    assert.ok(!body.includes('drawRectangle'), 'drawing over live text only hides it');
  });
});

describe('Phase 16 — PDF Compressor never returns a bigger file', () => {
  it('guards against growth and offers a real image-based level', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-file-tools.ts'), 'utf8');
    const body = src.slice(src.indexOf("id: 'pdf-compressor'"), src.indexOf('// 2. Reorder PDF Pages'));
    assert.ok(body.includes('compressedBytes.length >= originalSize'));
    assert.ok(body.includes("value: 'smallest'"));
    assert.ok(body.includes('rebuildPdfFromImages'));
  });
});

describe('Phase 16 — features the pages promise now exist and give right answers', () => {
  it('Word Unscrambler uses a real dictionary: "tca" gives act and cat; "listen" gives its anagrams', async () => {
    const a = await run('word-unscrambler', { letters: 'tca', minLength: 3 });
    assert.deepEqual(a.copyText.split(', ').sort(), ['act', 'cat']);
    const b = await run('word-unscrambler', { letters: 'listen', minLength: 6 });
    for (const w of ['enlist', 'inlets', 'listen', 'silent', 'tinsel']) assert.ok(b.copyText.split(', ').includes(w), w);
    const none = await run('word-unscrambler', { letters: 'zzzz', minLength: 3 });
    assert.match(none.headline, /Found 0 words/);
  });

  it('Pregnancy due date moves one day per day of cycle length away from 28', async () => {
    const day = (v) => new Date(v.details.find((d) => d.label === 'Estimated Due Date').value + ' UTC').getTime();
    const base = await run('pregnancy-due-date-milestone-calculator', { lastPeriodDate: '2026-02-01', cycleLength: 28 });
    const long = await run('pregnancy-due-date-milestone-calculator', { lastPeriodDate: '2026-02-01', cycleLength: 35 });
    const short = await run('pregnancy-due-date-milestone-calculator', { lastPeriodDate: '2026-02-01', cycleLength: 24 });
    assert.equal((day(long) - day(base)) / 86400000, 7);
    assert.equal((day(base) - day(short)) / 86400000, 4);
    assert.match(base.headline, /November 8, 2026/); // 1 Feb 2026 + 280 days, unchanged for the standard cycle
  });

  it('Pregnancy: a date long past or in the future is described honestly, never "99 weeks"', async () => {
    const old = await run('pregnancy-due-date-milestone-calculator', { lastPeriodDate: '2020-01-01', cycleLength: 28 });
    assert.doesNotMatch(old.subheadline, /\d{3,} weeks/);
    assert.match(old.subheadline, /more than 42 weeks ago/);
    assert.match(old.badge, /Past the due date/);
    const future = await run('pregnancy-due-date-milestone-calculator', { lastPeriodDate: '2099-01-01', cycleLength: 28 });
    assert.match(future.badge, /Not started yet/);
  });

  it('Fraction tool does real arithmetic', async () => {
    const f = async (n, d, op, n2, d2) => (await run('fraction-simplifier-arithmetic-calculator', { numerator: n, denominator: d, operation: op, numerator2: n2, denominator2: d2 })).headline;
    assert.match(await f(1, 2, 'add', 1, 3), /5 \/ 6/);
    assert.match(await f(3, 4, 'subtract', 1, 6), /7 \/ 12/);
    assert.match(await f(2, 3, 'multiply', 3, 5), /2 \/ 5/);
    assert.match(await f(1, 2, 'divide', 1, 4), /2 \/ 1/);
    assert.match(await f(24, 36, 'simplify', 1, 2), /2 \/ 3/);
    const bad = await runToolEngine('fraction-simplifier-arithmetic-calculator', { numerator: 1, denominator: 2, operation: 'divide', numerator2: 0, denominator2: 4 });
    assert.equal(bad.success, false);
  });

  it('Text formatter changes case, and case is applied before de-duplicating', async () => {
    const f = async (caseMode, text = 'hello world\nHELLO WORLD\nthe end. new start') =>
      (await run('quick-text-formatter', { text, dedupe: true, sort: false, removeBlank: true, caseMode })).copyText ?? '';
    const content = async (caseMode, text) => (await runToolEngine('quick-text-formatter', { text, dedupe: true, sort: false, removeBlank: true, caseMode })).resultView.content;
    assert.equal(await content('upper', 'a b\nA B'), 'A B');
    assert.equal(await content('lower', 'Ab\nAB'), 'ab');
    assert.equal(await content('title', 'the quick brown-fox'), 'The Quick Brown-Fox');
    assert.equal(await content('sentence', 'hello there. how ARE you'), 'Hello there. How are you');
    assert.equal(await content('keep', 'Ab\nAB'), 'Ab\nAB');
    void f;
  });
});

describe('Phase 16 — Images to PDF is safe with odd files', () => {
  it('only well-formed JPEGs are embedded as they are; everything else goes through the browser', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00]);
    assert.equal(hasJpegFrame(jpeg), true);
    assert.equal(hasJpegFrame(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), false, 'a PNG is not a JPEG');
    assert.equal(hasJpegFrame(new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x03, 0x00])), false, 'a truncated JPEG with no frame header');
    assert.equal(hasJpegFrame(new Uint8Array([])), false);
    assert.equal(hasJpegFrame(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01])), false, 'a zero-length segment must not loop');
  });

  it('never gives pdf-lib a raw PNG (its decoder can hang on unusual files)', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/pdf-file-tools.ts'), 'utf8');
    const body = src.slice(src.indexOf("id: 'images-png-heic-to-pdf-converter'"), src.indexOf('export const', src.indexOf("id: 'images-png-heic-to-pdf-converter'")));
    assert.ok(!body.includes('embedPng(b)'), 'raw bytes must not reach embedPng');
    assert.ok(body.includes('embedPng(dataUrlToBytes(converted.dataUrl))'), 'PNG comes only from the browser re-encode');
  });

  it('with no image it asks for one instead of producing an empty PDF', async () => {
    const res = await runToolEngine('images-png-heic-to-pdf-converter', { pageSize: 'a4' });
    assert.equal(res.success, false);
    assert.match(JSON.stringify(res.error || res), /Add at least one image/);
  });
});

const { stripImageMetadata } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/extra-image-tools.ts'));
const ascii = (t) => Array.from(Buffer.from(t, 'latin1'));
const u16 = (n) => [(n >> 8) & 255, n & 255];
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const contains = (bytes, text) => Buffer.from(bytes).includes(Buffer.from(text, 'latin1'));

describe('Phase 16 — EXIF/GPS remover really removes metadata, for JPEG and PNG', () => {
  const appSegment = (marker, payload) => [0xff, marker, ...u16(payload.length + 2), ...payload];
  const jpeg = new Uint8Array([
    0xff, 0xd8,
    ...appSegment(0xe0, ascii('JFIF      ')),
    ...appSegment(0xe1, ascii('Exif  GPSLatitude=51.5074N SECRETCAMERA')),
    ...appSegment(0xfe, ascii('comment with SECRETOWNER')),
    ...appSegment(0xed, ascii('Photoshop 3.0 SECRETIPTC')),
    ...appSegment(0xdb, [0x00, ...Array(64).fill(8)]),
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0xff, 0xd9
  ]);

  it('JPEG: GPS, camera, comment and IPTC segments are gone; the picture data is untouched', () => {
    assert.ok(contains(jpeg, 'GPSLatitude') && contains(jpeg, 'SECRETOWNER') && contains(jpeg, 'SECRETIPTC'), 'the test image starts with metadata');
    const out = stripImageMetadata(jpeg);
    assert.equal(out.kind, 'jpeg');
    assert.equal(out.removed, 3);
    for (const secret of ['GPSLatitude', 'SECRETCAMERA', 'SECRETOWNER', 'SECRETIPTC', 'Exif']) assert.ok(!contains(out.bytes, secret), secret);
    assert.ok(contains(out.bytes, 'JFIF'), 'the JFIF header stays');
    assert.deepEqual(Array.from(out.bytes.subarray(0, 2)), [0xff, 0xd8]);
    assert.ok(Buffer.from(out.bytes).includes(Buffer.from([0xff, 0xda, 0x00, 0x08])), 'the scan data is kept');
    assert.ok(out.bytes.length < jpeg.length);
  });

  const chunk = (type, data) => [...u32(data.length), ...ascii(type), ...data, 0, 0, 0, 0]; // CRC is copied, not recomputed
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    ...chunk('tEXt', ascii('Author SECRETAUTHOR')),
    ...chunk('eXIf', ascii('II* GPSLongitude=0.1278W')),
    ...chunk('iTXt', ascii('XML:com.adobe.xmp     SECRETXMP')),
    ...chunk('tIME', [7, 232, 1, 2, 3, 4, 5]),
    ...chunk('IDAT', [0x78, 0x9c, 0x63, 0x60, 0x00, 0x00, 0x00, 0x04, 0x00, 0x01]),
    ...chunk('IEND', [])
  ]);

  it('PNG: text, EXIF, XMP and timestamp chunks are removed (it used to return the file unchanged)', () => {
    assert.ok(contains(png, 'SECRETAUTHOR') && contains(png, 'GPSLongitude') && contains(png, 'SECRETXMP'));
    const out = stripImageMetadata(png);
    assert.equal(out.kind, 'png');
    assert.equal(out.removed, 4);
    for (const secret of ['SECRETAUTHOR', 'GPSLongitude', 'SECRETXMP', 'tEXt', 'eXIf', 'iTXt', 'tIME']) assert.ok(!contains(out.bytes, secret), secret);
    for (const keep of ['IHDR', 'IDAT', 'IEND']) assert.ok(contains(out.bytes, keep), keep);
    assert.ok(out.bytes.length < png.length);
  });

  it('a clean file is returned as it is and reported as having nothing to remove', () => {
    const clean = stripImageMetadata(stripImageMetadata(png).bytes);
    assert.equal(clean.removed, 0);
  });

  it('a damaged length never loops or reads past the end', () => {
    const broken = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 0x00, 0x01]);
    assert.doesNotThrow(() => stripImageMetadata(broken));
    assert.throws(() => stripImageMetadata(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])), /JPEG or PNG/);
  });

  it('never invents a photo: unreadable input is an error, not a stock image', async () => {
    const res = await runToolEngine('exif-gps-metadata-remover', { photo: 'not-a-real-file' });
    assert.equal(res.success, false);
  });
});

describe('Phase 16 — the EXIF remover example shows a real removal', () => {
  it('its sample photo carries demo GPS data that the tool then removes', async () => {
    const { getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));
    const example = getToolDefinition('exif-gps-metadata-remover').examples[0].values.photo;
    const before = Buffer.from(example.split(',')[1], 'base64');
    assert.ok(contains(before, 'DEMO GPS') && contains(before, 'DemoCam'), 'the sample really contains hidden data');
    const view = await run('exif-gps-metadata-remover', { photo: example });
    assert.match(view.headline, /Metadata removed/);
    assert.ok(!contains(view.download.content, 'DEMO GPS') && !contains(view.download.content, 'DemoCam'));
    assert.equal(view.download.content[0], 0xff);
  });
});
