import { test, expect, type Page } from '@playwright/test';
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray } from 'pdf-lib';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Real files, real browser: a scanned page is read with OCR, a CMYK picture and a JPEG 2000 picture do not break the
 * compressor, and the image compressor takes many files at once.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1280, height: 900 } });
test.setTimeout(240_000);

const runButton = (page: Page) => page.locator('xpath=//button[normalize-space()="Reset"]/preceding-sibling::button[1]');
const tmp = (name: string) => path.join(os.tmpdir(), name);

async function openTool(page: Page, slug: string) {
  await page.goto(`/tool/${slug}`);
  await expect(runButton(page)).toBeVisible();
}

async function download(page: Page): Promise<Buffer> {
  const button = page.getByRole('button', { name: /^Download/ }).first();
  await expect(button).toBeVisible({ timeout: 180_000 });
  const [d] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return fs.readFileSync((await d.path())!);
}

async function pictures(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  const out: Array<{ filter: string; colour: string; bytes: Buffer }> = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) {
      out.push({ filter: String(obj.dict.lookup(PDFName.of('Filter'))), colour: String(obj.dict.lookup(PDFName.of('ColorSpace'))), bytes: Buffer.from(obj.getContents()) });
    }
  }
  return out;
}

/** A page picture of big, clear words, made by the browser. */
async function textPicture(page: Page, lines: string[]): Promise<Buffer> {
  const b64 = await page.evaluate(async (lines) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 700;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#000';
    c.font = 'bold 64px Arial, Helvetica, sans-serif';
    lines.forEach((line, i) => c.fillText(line, 60, 120 + i * 110));
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(binary);
  }, lines);
  return Buffer.from(b64, 'base64');
}

/** A photo-like picture (smooth colour plus grain), as a PNG: the kind of file that gets much smaller as a JPEG. */
async function photoLike(page: Page, seed: number): Promise<Buffer> {
  const b64 = await page.evaluate(async (seed) => {
    const w = 900, h = 700;
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const c = canvas.getContext('2d')!; const img = c.createImageData(w, h); let s = seed;
    const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; const base = 128 + 70 * Math.sin(x / 80) * Math.cos(y / 60);
      img.data[i] = base + (rand() - 0.5) * 30; img.data[i + 1] = base * 0.9 + (rand() - 0.5) * 30; img.data[i + 2] = base * 0.7 + (rand() - 0.5) * 30; img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
    const u = new Uint8Array(await blob.arrayBuffer()); let bin = '';
    for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(bin);
  }, seed);
  return Buffer.from(b64, 'base64');
}

/** A PDF that holds only a picture of text: nothing in it can be selected. */
async function scannedPdf(png: Buffer, file: string): Promise<string> {
  const doc = await PDFDocument.create();
  const image = await doc.embedPng(png);
  const p = doc.addPage([700, 350]);
  p.drawImage(image, { x: 0, y: 0, width: 700, height: 350 });
  fs.writeFileSync(tmp(file), await doc.save());
  return tmp(file);
}

const PICTURE_MAKER = `
import sys, json, random
from PIL import Image
w, h = 1500, 2000
random.seed(7)
img = Image.new('CMYK', (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        base = int(120 + 90 * ((x * 3 + y) % 255) / 255)
        n = random.randint(-40, 40)
        px[x, y] = (max(0, min(255, base + n)), max(0, min(255, 200 - base // 2 + n)), max(0, min(255, 60 + n)), max(0, min(255, 30 + n // 2)))
img.save(sys.argv[1] + '.cmyk.jpg', quality=95)
rgb = img.convert('RGB')
n = w * h
pixels = list(rgb.get_flattened_data() if hasattr(rgb, 'get_flattened_data') else rgb.getdata())
r = sum(p[0] for p in pixels) / n
g = sum(p[1] for p in pixels) / n
b = sum(p[2] for p in pixels) / n
rgb.save(sys.argv[1] + '.jp2', quality_mode='rates', quality_layers=[8])
print(json.dumps({'mean': [r, g, b], 'w': w, 'h': h}))
`;

/** A Python that has Pillow (it writes the CMYK and JPEG 2000 test pictures), or null on a machine without one. */
function pythonWithPillow(): string | null {
  for (const exe of ['python3', 'python']) {
    try { execFileSync(exe, ['-c', 'import PIL'], { stdio: 'ignore' }); return exe; } catch { /* try the next one */ }
  }
  return null;
}

test.describe('Scans, colours and many images', () => {
  test('a scanned PDF is read with OCR on the device, and turning OCR off says so honestly', async ({ page }) => {
    await openTool(page, 'pdf-to-plain-text-converter');
    const png = await textPicture(page, ['Invoice 4471', 'Total due 250 rupees', 'Thank you']);
    const input = await scannedPdf(png, 'banao-scan.pdf');
    await page.locator('input[type="file"]').first().setInputFiles(input);
    await runButton(page).click();
    await expect(runButton(page)).toContainText(/Reading scanned page/, { timeout: 60_000 });
    await expect(page.getByText(/1 read from scans/).first()).toBeVisible({ timeout: 150_000 });
    const text = await page.locator('main').innerText();
    expect(text).toMatch(/invoice/i);
    expect(text).toContain('4471');
    expect(text).toMatch(/rupees/i);

    // Not one byte of the file left the page: the engine came from this site's own /ocr folder.
    // (Checked below by listening to requests in the next run.)
    await page.getByLabel(/Read scanned pages/).uncheck();
    await runButton(page).click();
    await expect(page.getByText(/No selectable text found/)).toBeVisible({ timeout: 30_000 });
  });

  test('OCR loads only from this site', async ({ page }) => {
    const outside: string[] = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) outside.push(r.url()); });
    await openTool(page, 'pdf-to-plain-text-converter');
    const png = await textPicture(page, ['Hello world']);
    await page.locator('input[type="file"]').first().setInputFiles(await scannedPdf(png, 'banao-scan2.pdf'));
    await runButton(page).click();
    await expect(page.getByText(/read from scans/).first()).toBeVisible({ timeout: 150_000 });
    expect(outside).toEqual([]);
  });

  test('a CMYK picture is converted to RGB with its colours kept, and a JPEG 2000 picture does not break the compressor', async ({ page }) => {
    const python = pythonWithPillow();
    test.skip(!python, 'Needs Python with Pillow to make a CMYK picture (pip install pillow)');
    const base = tmp('banao-colours');
    fs.writeFileSync(tmp('banao-maker.py'), PICTURE_MAKER);
    const info = JSON.parse(execFileSync(python!, [tmp('banao-maker.py'), base], { encoding: 'utf8', maxBuffer: 1 << 26 }));
    const cmyk = fs.readFileSync(`${base}.cmyk.jpg`);
    const jp2 = fs.readFileSync(`${base}.jp2`);

    const doc = await PDFDocument.create();
    const add = (stream: Uint8Array, entries: Record<string, unknown>, key: string) => {
      const ref = doc.context.register(doc.context.stream(stream, { Type: 'XObject', Subtype: 'Image', Width: info.w, Height: info.h, BitsPerComponent: 8, ...entries } as never));
      const p = doc.addPage([595, 842]);
      p.node.Resources()!.set(PDFName.of('XObject'), doc.context.obj({ [key]: ref }));
      p.node.set(PDFName.of('Contents'), doc.context.register(doc.context.stream(`q 595 0 0 842 0 0 cm /${key} Do Q`)));
    };
    add(cmyk, { ColorSpace: 'DeviceCMYK', Filter: 'DCTDecode', Decode: [1, 0, 1, 0, 1, 0, 1, 0] }, 'C1');
    add(jp2, { Filter: 'JPXDecode' }, 'J1');
    const input = tmp('banao-cmyk-jpx.pdf');
    fs.writeFileSync(input, await doc.save());

    await openTool(page, 'pdf-compressor');
    await page.locator('input[type="file"]').first().setInputFiles(input);
    await runButton(page).click();
    const out = await download(page);
    expect((await PDFDocument.load(out)).getPageCount()).toBe(2);

    const pics = await pictures(out);
    const cmykOut = pics.find((p) => p.filter.includes('DCTDecode') && p.colour.includes('DeviceRGB'));
    expect(cmykOut, 'the CMYK picture is now a smaller RGB JPEG').toBeTruthy();
    expect(cmykOut!.bytes.length).toBeLessThan(cmyk.length);
    // Same colours as before: the average colour of the new picture matches the CMYK original converted by Pillow.
    const mean: number[] = await page.evaluate(async (b64) => {
      const bin = atob(b64); const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([u], { type: 'image/jpeg' }));
      const c = document.createElement('canvas'); c.width = 200; c.height = Math.round(200 * bmp.height / bmp.width);
      const g = c.getContext('2d')!; g.drawImage(bmp, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, gr = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; return [r / n, gr / n, b / n];
    }, cmykOut!.bytes.toString('base64'));
    for (let i = 0; i < 3; i++) expect(Math.abs(mean[i] - info.mean[i])).toBeLessThan(14);

    // The JPEG 2000 picture: shrunk where the browser can open it, otherwise left exactly as it was. Never lost.
    expect(pics.some((p) => p.filter.includes('JPXDecode') || p.filter.includes('DCTDecode'))).toBe(true);
    expect(pics.length).toBe(2);
  });

  test('the image compressor takes many pictures at once and returns them in one ZIP', async ({ page }) => {
    await openTool(page, 'image-compressor');
    const files = [] as { name: string; mimeType: string; buffer: Buffer }[];
    for (let i = 0; i < 3; i++) {
      const png = await photoLike(page, 100 + i);
      files.push({ name: `shot-${i + 1}.png`, mimeType: 'image/png', buffer: png });
    }
    await page.locator('input[type="file"]').first().setInputFiles(files);
    await runButton(page).click();
    await expect(page.getByText(/3 images/).first()).toBeVisible({ timeout: 60_000 });
    const zip = await download(page);
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    const names: string[] = [];
    for (let i = 0; i + 30 < zip.length && zip.readUInt32LE(i) === 0x04034b50;) {
      const size = zip.readUInt32LE(i + 18), nl = zip.readUInt16LE(i + 26), el = zip.readUInt16LE(i + 28);
      names.push(zip.subarray(i + 30, i + 30 + nl).toString());
      i += 30 + nl + el + size;
    }
    expect(names.sort().map((n) => n.replace(/\.(jpg|webp)$/, ''))).toEqual(['shot-1', 'shot-2', 'shot-3']); // re-encoded, not kept as the bigger PNG
  });
});
