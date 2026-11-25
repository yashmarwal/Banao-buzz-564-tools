import { test, expect, type Page } from '@playwright/test';
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Honesty audit, verified in a real browser: every tool below used to promise something it did not do.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1280, height: 900 } });

const fixture = (name: string) => path.join(__dirname, 'fixtures', name);
const runButton = (page: Page) => page.locator('xpath=//button[normalize-space()="Reset"]/preceding-sibling::button[1]');

async function openTool(page: Page, slug: string) {
  await page.goto(`/tool/${slug}`);
  await expect(runButton(page)).toBeVisible();
}

async function upload(page: Page, files: string[]) {
  await page.locator('input[type="file"]').first().setInputFiles(files.map(fixture));
  await expect(page.getByText(/ready|file/i).first()).toBeVisible();
}

/** A real image made by the browser itself, so the test never depends on a hand-made fixture being valid. */
async function makeImage(page: Page, mime: string): Promise<Buffer> {
  const b64 = await page.evaluate((type) => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 48;
    const x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 64, 48);
    g.addColorStop(0, '#ff0000');
    g.addColorStop(1, '#0000ff');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 48);
    return c.toDataURL(type, 0.9).split(',')[1];
  }, mime);
  return Buffer.from(b64, 'base64');
}

async function runAndDownload(page: Page): Promise<Buffer> {
  await runButton(page).click();
  const download = page.getByRole('button', { name: /^Download/ }).first();
  await expect(download).toBeVisible({ timeout: 30000 });
  const [d] = await Promise.all([page.waitForEvent('download'), download.click()]);
  return fs.readFileSync((await d.path())!);
}

/** The text a PDF would give to anyone who selects and copies it. */
async function pdfText(bytes: Buffer): Promise<string> {
  const { extractPdfText } = await import('../packages/tool-engines/src/pdf-render');
  const { pages } = await extractPdfText(new Uint8Array(bytes));
  return pages.join('\n');
}

async function imageCount(bytes: Buffer): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  let n = 0;
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype'))?.toString() === '/Image') n++;
  }
  return n;
}

/** The first page image stored in a PDF, as JPEG bytes. */
async function firstJpeg(bytes: Buffer): Promise<Buffer> {
  const doc = await PDFDocument.load(bytes);
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype'))?.toString() === '/Image') return Buffer.from(obj.contents);
  }
  throw new Error('no image in PDF');
}

/** Average brightness (0 black, 255 white) of a horizontal strip of an image, measured by the browser. */
async function stripBrightness(page: Page, jpeg: Buffer, fromPct: number, toPct: number): Promise<number> {
  return page.evaluate(
    async ([b64, from, to]) => {
      const img = new Image();
      img.src = `data:image/${b64.startsWith('iVBOR') ? 'png' : 'jpeg'};base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const x = c.getContext('2d')!;
      x.drawImage(img, 0, 0);
      const y0 = Math.floor(c.height * (from as number));
      const h = Math.max(1, Math.floor(c.height * ((to as number) - (from as number))));
      const data = x.getImageData(0, y0, c.width, h).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      return sum / (data.length / 4);
    },
    [jpeg.toString('base64'), fromPct, toPct] as const
  );
}

test.describe('PDF tools', () => {
  test('the redactor leaves no extractable text, where the original had some', async ({ page }) => {
    const original = fs.readFileSync(fixture('sample-5page.pdf'));
    expect((await pdfText(original)).replace(/\s/g, '').length).toBeGreaterThan(20); // the fixture really has text

    await openTool(page, 'pdf-true-text-redactor');
    await upload(page, ['sample-5page.pdf']);
    const out = await runAndDownload(page);

    expect((await pdfText(out)).replace(/\s/g, '')).toBe('');
    expect((await PDFDocument.load(out)).getPageCount()).toBe(5);
    expect(await imageCount(out)).toBe(5); // pages are now pictures

    // The black band is burned into the pixels (header = top 15%); the rest of the page is still white paper.
    const jpeg = await firstJpeg(out);
    expect(await stripBrightness(page, jpeg, 0.02, 0.13)).toBeLessThan(40);
    expect(await stripBrightness(page, jpeg, 0.4, 0.6)).toBeGreaterThan(220);
    await expect(page.getByText(/0 characters of text left/i).first()).toBeVisible();
  });

  test('the redactor refuses to run without a file', async ({ page }) => {
    await openTool(page, 'pdf-true-text-redactor');
    await runButton(page).click();
    await expect(page.getByText(/Add a file to continue|PDF needed/i).first()).toBeVisible();
  });

  test('Images to PDF really puts every chosen image on its own page', async ({ page }) => {
    await openTool(page, 'images-png-heic-to-pdf-converter');
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: await makeImage(page, 'image/jpeg') },
      { name: 'graphic.png', mimeType: 'image/png', buffer: await makeImage(page, 'image/png') }
    ]);
    const out = await runAndDownload(page);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(2);
    expect(await imageCount(out)).toBeGreaterThanOrEqual(2);
  });

  test('Images to PDF never freezes on an unusual PNG (pdf-lib alone hangs forever on this one)', async ({ page }) => {
    await openTool(page, 'images-png-heic-to-pdf-converter');
    await upload(page, ['transparent.png']);
    await runButton(page).click();
    // either a PDF or a clear message, but the page must stay alive
    await expect(page.getByRole('button', { name: /^Download/ }).or(page.getByText(/Image not supported/i)).first()).toBeVisible({ timeout: 20000 });
  });

  test('the compressor never returns a file bigger than the one it was given', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    await upload(page, ['sample-5page.pdf']);
    const out = await runAndDownload(page);
    expect(out.length).toBeLessThanOrEqual(fs.statSync(fixture('sample-5page.pdf')).size);
  });

  test('the signature tool says it is a typed stamp, not a certified signature', async ({ page }) => {
    await openTool(page, 'pdf-e-signature-pad');
    await upload(page, ['sample-5page.pdf']);
    await runButton(page).click();
    await expect(page.getByText(/Typed signature/i).first()).toBeVisible({ timeout: 20000 });
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/Signed & Certified|Verified Stamp|Digitally Signed|legal signature/i);
    expect(text).toMatch(/not a cryptographic or certified digital signature/i);
  });
});

test.describe('Image tools', () => {
  test('the image compressor keeps your image when compressing would make it bigger', async ({ page }) => {
    await openTool(page, 'image-compressor');
    await upload(page, ['sample.jpg']); // a tiny image: re-encoding can only make it bigger
    const out = await runAndDownload(page);
    expect(out.length).toBeLessThanOrEqual(fs.statSync(fixture('sample.jpg')).size);
    await expect(page.getByText(/Already as small as it can get/i).first()).toBeVisible();
  });
});

/** A PDF with a known number of pages of a known size, so a merged result can be checked page by page. */
async function makePdf(pages: number, size: number): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([size, size]);
  return Buffer.from(await doc.save());
}

test.describe('Adding several files', () => {
  test('PDF Merger keeps files added one at a time, needs two, can reorder, and merges in the order shown', async ({ page }) => {
    await openTool(page, 'pdf-merger');
    const input = page.locator('input[type="file"]').first();
    const small = { name: 'small.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 200) };
    const big = { name: 'big.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 300) };

    await input.setInputFiles(small);
    await runButton(page).click();
    await expect(page.getByText(/Add one more PDF/i).first()).toBeVisible(); // one PDF is not a merge

    await input.setInputFiles(big); // a second pick ADDS to the first instead of replacing it
    const list = page.getByRole('list', { name: 'Files in order' });
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(list.getByRole('listitem').nth(0)).toContainText('small.pdf');
    await expect(list.getByRole('listitem').nth(1)).toContainText('big.pdf');

    await page.getByRole('button', { name: 'Move big.pdf up' }).click();
    await expect(list.getByRole('listitem').nth(0)).toContainText('big.pdf');

    const merged = await PDFDocument.load(await runAndDownload(page));
    expect(merged.getPageCount()).toBe(5);
    expect(merged.getPage(0).getWidth()).toBe(300); // big.pdf's pages come first now
    expect(merged.getPage(4).getWidth()).toBe(200);
  });

  test('a file can be removed from the list, and picking several files at once works too', async ({ page }) => {
    await openTool(page, 'pdf-merger');
    const files = [
      { name: 'one.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 200) },
      { name: 'two.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 210) },
      { name: 'three.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 220) }
    ];
    await page.locator('input[type="file"]').first().setInputFiles(files);
    const list = page.getByRole('list', { name: 'Files in order' });
    await expect(list.getByRole('listitem')).toHaveCount(3);
    await page.getByRole('button', { name: 'Remove two.pdf' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(2);
    const merged = await PDFDocument.load(await runAndDownload(page));
    expect(merged.getPageCount()).toBe(2);
  });

  test('a single-file tool still replaces its file instead of piling them up', async ({ page }) => {
    await openTool(page, 'pdf-compressor');
    const input = page.locator('input[type="file"]').first();
    await input.setInputFiles({ name: 'first.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 200) });
    await input.setInputFiles({ name: 'second.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 200) });
    await expect(page.getByText('second.pdf').first()).toBeVisible();
    await expect(page.getByText('first.pdf')).toHaveCount(0);
  });

  test('Images to PDF also adds images one at a time', async ({ page }) => {
    await openTool(page, 'images-png-heic-to-pdf-converter');
    const input = page.locator('input[type="file"]').first();
    await input.setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await makeImage(page, 'image/jpeg') });
    await input.setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: await makeImage(page, 'image/png') });
    await expect(page.getByRole('list', { name: 'Files in order' }).getByRole('listitem')).toHaveCount(2);
    expect((await PDFDocument.load(await runAndDownload(page))).getPageCount()).toBe(2);
  });
});

test.describe('Tray', () => {
  test('sending a merged PDF to the Tray saves the file only, not a caption about it', async ({ page }) => {
    await page.goto('/studio');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/studio?tool=pdf-merger');
    const panel = page.getByRole('tabpanel');
    const input = panel.locator('input[type="file"]').first();
    await input.setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 200) });
    await input.setInputFiles({ name: 'b.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 200) });
    await panel.locator('xpath=//button[normalize-space()="Reset"]/preceding-sibling::button[1]').click();

    await panel.getByRole('button', { name: /Send to Tray/ }).click();
    const toggle = page.getByRole('button', { name: /^Tray, / });
    await expect(toggle).toHaveAccessibleName('Tray, 1 item');
    await toggle.click();
    const drawer = page.getByRole('complementary', { name: 'Tray' });
    await expect(drawer).toContainText('merged-document.pdf');
    await expect(drawer).not.toContainText('PDF Merger result');
    await expect(drawer).not.toContainText('generated via Banao Buzz');
  });
});

test.describe('Privacy tools', () => {
  const NUL = String.fromCharCode(0);
  const u32 = (n: number) => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

  test('the EXIF remover strips GPS and camera data from a JPEG', async ({ page }) => {
    await openTool(page, 'exif-gps-metadata-remover');
    const jpeg = await makeImage(page, 'image/jpeg');
    const payload = Buffer.from(`Exif${NUL}${NUL}GPSLatitude=51.5074N SECRETCAMERA`, 'latin1');
    const segment = Buffer.concat([Buffer.from([0xff, 0xe1, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
    const withExif = Buffer.concat([jpeg.subarray(0, 2), segment, jpeg.subarray(2)]);
    expect(withExif.includes('SECRETCAMERA')).toBe(true);

    await page.locator('input[type="file"]').first().setInputFiles({ name: 'trip.jpg', mimeType: 'image/jpeg', buffer: withExif });
    const out = await runAndDownload(page);
    expect(out.includes('SECRETCAMERA')).toBe(false);
    expect(out.includes('GPSLatitude')).toBe(false);
    expect(out[0]).toBe(0xff);
    expect(out.length).toBeLessThan(withExif.length);
    // still a picture: the browser can decode it
    expect(await stripBrightness(page, out, 0, 1)).toBeGreaterThan(0);
  });

  test('the EXIF remover strips text chunks from a PNG (it used to return the file unchanged)', async ({ page }) => {
    await openTool(page, 'exif-gps-metadata-remover');
    const png = await makeImage(page, 'image/png');
    const data = Buffer.from(`Author${NUL}SECRETAUTHOR`, 'latin1');
    const chunk = Buffer.concat([u32(data.length), Buffer.from('tEXt', 'latin1'), data, Buffer.alloc(4)]);
    const withText = Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]); // right after the 25-byte IHDR chunk
    expect(withText.includes('SECRETAUTHOR')).toBe(true);

    await page.locator('input[type="file"]').first().setInputFiles({ name: 'shot.png', mimeType: 'image/png', buffer: withText });
    const out = await runAndDownload(page);
    expect(out.includes('SECRETAUTHOR')).toBe(false);
    expect(out.includes('tEXt')).toBe(false);
    expect(out.subarray(1, 4).toString('latin1')).toBe('PNG');
  });
});

test.describe('Tools that were not what they said', () => {
  test('hidden fakes are gone from the library and their pages', async ({ page }) => {
    for (const slug of ['gif-maker-from-images', 'pdf-to-powerpoint-converter', 'image-watermark-eraser', 'bulk-image-format-converter', 'pdf-add-image-logo-watermark']) {
      const res = await page.goto(`/tool/${slug}`);
      expect(res?.status(), slug).toBe(404);
    }
  });

  test('the Pomodoro timer actually counts down and moves to a break', async ({ page }) => {
    await openTool(page, 'pomodoro-focus-timer');
    await runButton(page).click();
    const timer = page.getByRole('timer');
    await expect(timer).toContainText('25:00');
    await page.getByRole('button', { name: 'Start focus' }).click();
    await expect(timer).not.toContainText('25:00', { timeout: 5000 });
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(timer).toContainText(/Short break/i);
    await expect(timer).toContainText('05:00');
  });

  test('the chess clock runs, hands over on tap, and shows whose move it is', async ({ page }) => {
    await openTool(page, 'chess-clock-multi-player-turn-timer');
    await runButton(page).click();
    const white = page.getByRole('button', { name: /^White clock/ });
    const black = page.getByRole('button', { name: /^Black clock/ });
    await expect(white).toContainText('10:00');
    await white.click(); // White starts the clock
    await expect(page.locator('[role="status"]', { hasText: /to move|Paused|start the clock|ran out/ })).toContainText('White to move');
    await page.waitForTimeout(1300);
    await white.click(); // White finishes the move: +5 s increment, Black's clock starts
    await expect(page.locator('[role="status"]', { hasText: /to move|Paused|start the clock|ran out/ })).toContainText('Black to move');
    await expect(white).toContainText(/10:0[2-4]/); // 10:00 - ~1.3 s + 5 s
    await page.waitForTimeout(1200);
    await expect(black).not.toContainText('10:00');
  });

  test('the mortgage calculator shows the year-by-year schedule it promises', async ({ page }) => {
    await openTool(page, 'mortgage-amortization-calculator');
    await runButton(page).click();
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    await expect(table.getByRole('row')).toHaveCount(31); // header + 30 years
    await expect(table.getByRole('columnheader').nth(3)).toHaveText('Balance left');
  });

  test('the word unscrambler finds real words', async ({ page }) => {
    await openTool(page, 'word-unscrambler');
    await page.getByLabel(/Scrambled Letters/i).fill('tca');
    await runButton(page).click();
    await expect(page.getByText(/Found 2 words/i).first()).toBeVisible({ timeout: 20000 });
    await expect(page.locator('main')).toContainText(/act, cat/);
  });

  test('the cURL converter writes valid code for the default example', async ({ page }) => {
    await openTool(page, 'curl-to-code-converter');
    await page.getByLabel(/cURL Command/i).fill(`curl -X POST "https://api.example.com/v1/users" -H "Content-Type: application/json" -d '{"name": "Alice", "role": "admin"}'`);
    await page.getByLabel(/Target Language/i).selectOption('javascript');
    await runButton(page).click();
    const text = await page.locator('main').innerText();
    expect(text).toContain('body: "{\\"name\\": \\"Alice\\", \\"role\\": \\"admin\\"}"');
    expect(text).not.toContain('JSON.stringify({)');
  });
});
