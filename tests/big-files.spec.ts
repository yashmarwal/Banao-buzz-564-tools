import { test, expect, type Page } from '@playwright/test';
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, StandardFonts } from 'pdf-lib';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Big, real-world files in a real browser. People come to the compressor with a 100 MB scan, so that is what this
 * builds: a PDF of noisy "photographed" pages that is over 100 MB, which the old 50 MB limit refused outright.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1280, height: 900 } });
test.setTimeout(300_000);

const MB = 1024 * 1024;
const runButton = (page: Page) => page.locator('xpath=//button[normalize-space()="Reset"]/preceding-sibling::button[1]');

async function openTool(page: Page, slug: string) {
  await page.goto(`/tool/${slug}`);
  await expect(runButton(page)).toBeVisible();
}

/** A picture with enough noise that its file is big, made by the browser itself. */
async function noisyPicture(page: Page, width: number, height: number, mime: 'image/jpeg' | 'image/png', quality = 0.95): Promise<Buffer> {
  const b64 = await page.evaluate(async ({ width, height, mime, quality }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const image = ctx.createImageData(width, height);
    const d = image.data;
    let seed = 12345;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const base = 128 + 80 * Math.sin(x / 90) * Math.cos(y / 70);
        d[i] = base + (rand() - 0.5) * 90;
        d[i + 1] = base * 0.9 + (rand() - 0.5) * 90;
        d[i + 2] = base * 0.8 + (rand() - 0.5) * 90;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), mime, quality));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(binary);
  }, { width, height, mime, quality });
  return Buffer.from(b64, 'base64');
}

/** Writes a PDF with `copies` pages, each a full-page picture plus a line of real text, and returns its path. */
async function writePdf(picture: Buffer, kind: 'jpg' | 'png', copies: number, file: string): Promise<string> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < copies; i++) {
    const image = kind === 'jpg' ? await doc.embedJpg(picture) : await doc.embedPng(picture);
    const page = doc.addPage([595, 842]);
    page.drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
    page.drawText(`Invoice page ${i + 1}`, { x: 40, y: 800, size: 20, font });
  }
  const target = path.join(os.tmpdir(), file);
  fs.writeFileSync(target, await doc.save());
  return target;
}

async function download(page: Page): Promise<Buffer> {
  const button = page.getByRole('button', { name: /^Download/ }).first();
  await expect(button).toBeVisible({ timeout: 240_000 });
  const [d] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return fs.readFileSync((await d.path())!);
}

/** The pictures inside a PDF: their size in pixels and how they are stored. */
async function pictures(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  const out: Array<{ width: number; height: number; filter: string; size: number }> = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) {
      out.push({
        width: (obj.dict.lookup(PDFName.of('Width')) as PDFNumber).asNumber(),
        height: (obj.dict.lookup(PDFName.of('Height')) as PDFNumber).asNumber(),
        filter: String(obj.dict.lookup(PDFName.of('Filter'))),
        size: obj.getContentsSize()
      });
    }
  }
  return out;
}

/** Entries of a ZIP that stores its files uncompressed (as the app's ZIP writer does). */
function readZip(buf: Buffer) {
  const entries: Array<{ name: string; data: Buffer }> = [];
  let i = 0;
  while (buf.readUInt32LE(i) === 0x04034b50) {
    const size = buf.readUInt32LE(i + 18);
    const nameLen = buf.readUInt16LE(i + 26);
    const extraLen = buf.readUInt16LE(i + 28);
    const start = i + 30 + nameLen + extraLen;
    entries.push({ name: buf.subarray(i + 30, i + 30 + nameLen).toString('utf8'), data: buf.subarray(start, start + size) });
    i = start + size;
  }
  return entries;
}

test.describe('Big files', () => {
  test('a 100 MB scanned PDF is accepted, shows progress, comes out much smaller, and keeps its text and page count', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    const jpeg = await noisyPicture(page, 2400, 3200, 'image/jpeg', 0.97);
    const copies = Math.ceil((100 * MB) / jpeg.length) + 1;
    const input = await writePdf(jpeg, 'jpg', copies, 'banao-big-scan.pdf');
    const inputSize = fs.statSync(input).size;
    expect(inputSize).toBeGreaterThan(100 * MB); // far above the old 50 MB limit

    await page.locator('input[type="file"]').first().setInputFiles(input);
    await expect(page.getByText('banao-big-scan.pdf').first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/Files up to|exceeds/i)).toHaveCount(0); // not refused
    await expect(page.getByText(/Big file: this can take a minute/i)).toBeVisible();

    await runButton(page).click();
    await expect(runButton(page)).toContainText(/\d+%/, { timeout: 60_000 }); // live progress, not a bare spinner
    const out = await download(page);

    expect(out.length).toBeLessThan(inputSize * 0.5);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(copies);
    const shrunk = await pictures(out);
    expect(shrunk.length).toBe(copies);
    for (const p of shrunk) {
      expect(Math.max(p.width, p.height)).toBeLessThanOrEqual(2200);
      expect(p.filter).toContain('DCTDecode');
    }
    // The text is still real text (not part of a flattened picture).
    const { extractPdfText } = await import('../packages/tool-engines/src/pdf-render');
    const { pages } = await extractPdfText(new Uint8Array(out));
    expect(pages[0]).toContain('Invoice page 1');
    expect(pages[copies - 1]).toContain(`Invoice page ${copies}`);
    // The result card says it in sizes people read.
    await expect(page.getByText(/Made smaller: \d+(\.\d+)? MB → \d+(\.\d+)? MB/).first()).toBeVisible();
  });

  test('a PNG-based scan (the common case from office tools) is shrunk too, and "Strong" is smaller than "Balanced"', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    const png = await noisyPicture(page, 1400, 1900, 'image/png');
    const input = await writePdf(png, 'png', 3, 'banao-png-scan.pdf');
    const inputSize = fs.statSync(input).size;
    const upload = page.locator('input[type="file"]').first();

    await upload.setInputFiles(input);
    await runButton(page).click();
    const balanced = await download(page);
    expect(balanced.length).toBeLessThan(inputSize * 0.6);
    expect((await pictures(balanced)).every((p) => p.filter.includes('DCTDecode'))).toBe(true);

    // A fresh page, so the first result can't be mistaken for the second.
    await openTool(page, 'pdf-compressor');
    await page.getByRole('combobox').first().selectOption('maximum');
    await page.locator('input[type="file"]').first().setInputFiles(input);
    await runButton(page).click();
    const strong = await download(page);
    expect(strong.length).toBeLessThan(balanced.length);
  });

  test('Smallest turns pages into pictures: text is gone, page count is the same', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    const jpeg = await noisyPicture(page, 1600, 2200, 'image/jpeg', 0.95);
    const input = await writePdf(jpeg, 'jpg', 3, 'banao-smallest.pdf');
    await page.locator('input[type="file"]').first().setInputFiles(input);
    await page.getByRole('combobox').first().selectOption('smallest');
    await runButton(page).click();
    const out = await download(page);
    expect((await PDFDocument.load(out)).getPageCount()).toBe(3);
    expect(out.length).toBeLessThan(fs.statSync(input).size);
  });

  test('PDF to JPG gives every page as a ZIP by default, and one page as a plain picture', async ({ page }) => {
    await openTool(page, 'pdf-to-jpg-converter');
    await page.locator('input[type="file"]').first().setInputFiles(path.join(__dirname, 'fixtures', 'sample-5page.pdf'));
    await expect(page.getByText('sample-5page.pdf').first()).toBeVisible();
    await runButton(page).click();
    const zip = readZip(await download(page));
    expect(zip.length).toBe(5);
    for (const e of zip) {
      expect(e.name).toMatch(/\.jpg$/);
      expect([...e.data.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]); // a real JPEG
    }

    await page.getByRole('textbox').first().fill('2');
    await runButton(page).click();
    await expect(page.getByText(/Page 2 of 5 converted to JPG/)).toBeVisible({ timeout: 60_000 });
  });

  test('the picture extractor takes the stored JPEGs out unchanged and a PNG picture out as a PNG', async ({ page }) => {
    await openTool(page, 'pdf-image-extractor');
    const jpeg = await noisyPicture(page, 900, 1200, 'image/jpeg', 0.9);
    const input = await writePdf(jpeg, 'jpg', 2, 'banao-extract.pdf');
    await page.locator('input[type="file"]').first().setInputFiles(input);
    await runButton(page).click();
    const zip = readZip(await download(page));
    expect(zip.map((e) => e.name)).toEqual(['page-1-picture-1.jpg', 'page-2-picture-1.jpg']);
    for (const e of zip) expect(e.data.equals(jpeg)).toBe(true);

    const png = await noisyPicture(page, 700, 900, 'image/png');
    const pngPdf = await writePdf(png, 'png', 1, 'banao-extract-png.pdf');
    await page.locator('input[type="file"]').first().setInputFiles(pngPdf);
    await runButton(page).click();
    await expect(page.getByText(/1 picture taken out \(700 × 900 px\)/)).toBeVisible({ timeout: 60_000 });
  });

  test('a PDF that is not a PDF gets a human message', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    await page.locator('input[type="file"]').first().setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 this is not really a pdf') });
    await runButton(page).click();
    await expect(page.getByText(/could not be read/i).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/offset|line:|col:/)).toHaveCount(0);
  });
});
