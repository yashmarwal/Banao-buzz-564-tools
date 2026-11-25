import { test, expect, type Page } from '@playwright/test';
import { PDFDict, PDFDocument, PDFName, degrees, rgb, StandardFonts } from 'pdf-lib';
import fs from 'node:fs';
import path from 'node:path';

/**
 * The five tools that used to be hidden because they only pretended. Each is run in a real browser on real files, and
 * the output is checked by something other than the code that wrote it: Chromium's own GIF decoder, an unzip, and the
 * app's PDF renderer. Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1280, height: 900 } });

const fixture = (name: string) => path.join(__dirname, 'fixtures', name);
const runButton = (page: Page) => page.locator('xpath=//button[normalize-space()="Reset"]/preceding-sibling::button[1]');

async function openTool(page: Page, slug: string) {
  await page.goto(`/tool/${slug}`);
  await expect(runButton(page)).toBeVisible();
}

type Upload = { name: string; mimeType: string; buffer: Buffer };

async function setFiles(page: Page, fieldId: string, files: Upload[]) {
  await page.locator(`#file-input-${fieldId}`).setInputFiles(files);
  await expect(page.getByText(files[files.length - 1].name).first()).toBeVisible(); // it shows up in the upload box
  // the form reads files asynchronously: Run waits for it, so wait until nothing says "Reading"
  await expect(runButton(page)).not.toContainText('Reading');
}

async function download(page: Page): Promise<{ bytes: Buffer; name: string }> {
  const button = page.getByRole('button', { name: /^Download/ }).first();
  await expect(button).toBeVisible({ timeout: 45000 });
  const [d] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const bytes = fs.readFileSync((await d.path())!);
  // SAVE_SAMPLES=<folder> keeps every download so it can be opened in other programs too.
  if (process.env.SAVE_SAMPLES) {
    fs.mkdirSync(process.env.SAVE_SAMPLES, { recursive: true });
    fs.writeFileSync(path.join(process.env.SAVE_SAMPLES, `${Date.now()}-${d.suggestedFilename()}`), bytes);
  }
  return { bytes, name: d.suggestedFilename() };
}

async function runAndDownload(page: Page) {
  await runButton(page).click();
  return download(page);
}

/** A picture drawn by the browser: a solid colour, or a smooth gradient, optionally with a black "stamp" on it. */
async function makeImage(
  page: Page,
  o: { w?: number; h?: number; color?: string; gradient?: boolean; stamp?: { x: number; y: number; w: number; h: number }; mime?: string; quality?: number }
): Promise<Buffer> {
  const b64 = await page.evaluate((opts) => {
    const w = opts.w ?? 60, h = opts.h ?? 40;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d')!;
    if (opts.gradient) {
      const img = x.createImageData(w, h);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const i = (yy * w + xx) * 4;
        img.data[i] = 40 + xx; img.data[i + 1] = 60 + yy; img.data[i + 2] = 130; img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    } else {
      x.fillStyle = opts.color ?? '#ff0000';
      x.fillRect(0, 0, w, h);
    }
    if (opts.stamp) { x.fillStyle = '#000000'; x.fillRect(opts.stamp.x, opts.stamp.y, opts.stamp.w, opts.stamp.h); }
    return c.toDataURL(opts.mime ?? 'image/png', opts.quality ?? 0.92).split(',')[1];
  }, o);
  return Buffer.from(b64, 'base64');
}

/** An unzip: reads the central directory and returns each stored entry. */
function unzip(bytes: Buffer): Record<string, Buffer> {
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i--) if (bytes.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  expect(eocd, 'a ZIP end record').toBeGreaterThanOrEqual(0);
  const count = bytes.readUInt16LE(eocd + 10);
  let at = bytes.readUInt32LE(eocd + 16);
  const out: Record<string, Buffer> = {};
  for (let n = 0; n < count; n++) {
    expect(bytes.readUInt32LE(at)).toBe(0x02014b50);
    const size = bytes.readUInt32LE(at + 24);
    const nameLen = bytes.readUInt16LE(at + 28);
    const extra = bytes.readUInt16LE(at + 30);
    const comment = bytes.readUInt16LE(at + 32);
    const local = bytes.readUInt32LE(at + 42);
    const name = bytes.subarray(at + 46, at + 46 + nameLen).toString('utf8');
    const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
    out[name] = bytes.subarray(start, start + size);
    at += 46 + nameLen + extra + comment;
  }
  return out;
}

/** What Chromium's own decoder makes of a GIF: frame count, how long each shows, and a pixel from each. */
async function decodeGif(page: Page, gif: Buffer, at: { x: number; y: number }) {
  return page.evaluate(
    async ([b64, point]) => {
      const bin = atob(b64 as string);
      const data = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      const decoder = new (window as any).ImageDecoder({ data, type: 'image/gif' });
      await decoder.tracks.ready;
      const frameCount = decoder.tracks.selectedTrack.frameCount;
      const frames: { duration: number; rgb: number[]; w: number; h: number }[] = [];
      for (let i = 0; i < frameCount; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        const c = document.createElement('canvas');
        c.width = image.displayWidth; c.height = image.displayHeight;
        const x = c.getContext('2d')!;
        x.drawImage(image, 0, 0);
        const px = x.getImageData((point as any).x, (point as any).y, 1, 1).data;
        frames.push({ duration: image.duration, rgb: [px[0], px[1], px[2]], w: c.width, h: c.height });
        image.close();
      }
      return { frameCount, frames };
    },
    [gif.toString('base64'), at] as const
  );
}

test.describe('the rebuilt tools are live', () => {
  for (const slug of ['gif-maker-from-images', 'pdf-to-powerpoint-converter', 'image-watermark-eraser', 'bulk-image-format-converter', 'pdf-add-image-logo-watermark']) {
    test(`${slug} has a page`, async ({ page }) => {
      const res = await page.goto(`/tool/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(runButton(page)).toBeVisible();
    });
  }
});

test.describe('GIF maker', () => {
  test('makes a real animated GIF: every picture is a frame, in order, with the delay you chose', async ({ page }) => {
    await openTool(page, 'gif-maker-from-images');
    await setFiles(page, 'file', [
      { name: 'red.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#ff0000' }) },
      { name: 'green.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#00ff00' }) },
      { name: 'blue.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#0000ff' }) }
    ]);
    await page.getByLabel(/Time per Picture/).fill('250');
    const { bytes, name } = await runAndDownload(page);

    expect(name).toBe('animation.gif');
    expect(bytes.subarray(0, 6).toString('latin1')).toBe('GIF89a'); // a real GIF, not a PNG with a .gif name
    const decoded = await decodeGif(page, bytes, { x: 30, y: 20 });
    expect(decoded.frameCount).toBe(3);
    expect(decoded.frames.map((f) => Math.round(f.duration / 1000))).toEqual([250, 250, 250]);
    const [r, g, b] = decoded.frames.map((f) => f.rgb);
    expect(r[0]).toBeGreaterThan(240); expect(r[1]).toBeLessThan(15); expect(r[2]).toBeLessThan(15);
    expect(g[1]).toBeGreaterThan(240); expect(g[0]).toBeLessThan(15);
    expect(b[2]).toBeGreaterThan(240); expect(b[0]).toBeLessThan(15);
    await expect(page.getByText('3 pictures', { exact: false }).first()).toBeVisible();
  });

  test('the order you set is the order it plays', async ({ page }) => {
    await openTool(page, 'gif-maker-from-images');
    await setFiles(page, 'file', [
      { name: 'red.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#ff0000' }) },
      { name: 'blue.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#0000ff' }) }
    ]);
    await page.getByRole('button', { name: 'Move red.png down' }).click();
    const { bytes } = await runAndDownload(page);
    const decoded = await decodeGif(page, bytes, { x: 5, y: 5 });
    expect(decoded.frames[0].rgb[2]).toBeGreaterThan(240); // blue first now
    expect(decoded.frames[1].rgb[0]).toBeGreaterThan(240);
  });

  test('pictures of different shapes all fit inside the first one, nothing is cut off', async ({ page }) => {
    await openTool(page, 'gif-maker-from-images');
    await setFiles(page, 'file', [
      { name: 'wide.png', mimeType: 'image/png', buffer: await makeImage(page, { w: 200, h: 100, color: '#ff0000' }) },
      { name: 'tall.png', mimeType: 'image/png', buffer: await makeImage(page, { w: 100, h: 200, color: '#0000ff' }) }
    ]);
    const { bytes } = await runAndDownload(page);
    const d = await decodeGif(page, bytes, { x: 100, y: 50 });
    expect(d.frames[0].w).toBe(200); // the GIF takes the first picture's shape
    expect(d.frames[0].h).toBe(100);
    expect(d.frames[1].rgb[2]).toBeGreaterThan(240); // the tall one is in the middle...
    const corner = (await decodeGif(page, bytes, { x: 5, y: 50 })).frames[1].rgb; // ...with white either side
    expect(corner.every((v) => v > 240)).toBe(true);
  });

  test('one picture is not an animation, and it says so', async ({ page }) => {
    await openTool(page, 'gif-maker-from-images');
    await setFiles(page, 'file', [{ name: 'only.png', mimeType: 'image/png', buffer: await makeImage(page, {}) }]);
    await runButton(page).click();
    await expect(page.getByText('Add at least two pictures').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });
});

test.describe('Bulk image format converter', () => {
  test('converts every image, not just the first, and delivers one ZIP', async ({ page }) => {
    await openTool(page, 'bulk-image-format-converter');
    await setFiles(page, 'file', [
      { name: 'one.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#ff0000' }) },
      { name: 'two.jpg', mimeType: 'image/jpeg', buffer: await makeImage(page, { color: '#00ff00', mime: 'image/jpeg' }) },
      { name: 'three.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#0000ff' }) }
    ]);
    await page.getByLabel(/Convert To/).selectOption('jpg');
    const { bytes, name } = await runAndDownload(page);

    expect(name).toBe('converted-jpg-images.zip');
    const zip = unzip(bytes);
    expect(Object.keys(zip).sort()).toEqual(['one.jpg', 'three.jpg', 'two.jpg']);
    for (const data of Object.values(zip)) expect([data[0], data[1]]).toEqual([0xff, 0xd8]); // genuine JPEGs
    await expect(page.getByText('3 of 3 images')).toBeVisible();
  });

  test('WebP output is real WebP, and one image comes back as itself, not a ZIP', async ({ page }) => {
    await openTool(page, 'bulk-image-format-converter');
    await setFiles(page, 'file', [{ name: 'holiday photo.png', mimeType: 'image/png', buffer: await makeImage(page, { gradient: true, w: 80, h: 60 }) }]);
    const { bytes, name } = await runAndDownload(page);
    expect(name).toBe('holiday photo.webp');
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('latin1')).toBe('WEBP');
  });

  test('a damaged file is named and skipped; the good ones are still converted', async ({ page }) => {
    await openTool(page, 'bulk-image-format-converter');
    await setFiles(page, 'file', [
      { name: 'good.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#ff0000' }) },
      { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('this is not an image at all') },
      { name: 'good2.png', mimeType: 'image/png', buffer: await makeImage(page, { color: '#0000ff' }) }
    ]);
    await page.getByLabel(/Convert To/).selectOption('png');
    const { bytes } = await runAndDownload(page);
    expect(Object.keys(unzip(bytes)).sort()).toEqual(['good.png', 'good2.png']);
    await expect(page.getByText(/broken\.png/).first()).toBeVisible();
    await expect(page.getByText('2 of 3 images')).toBeVisible();
  });

  test('when nothing can be read it says so and offers no download', async ({ page }) => {
    await openTool(page, 'bulk-image-format-converter');
    await setFiles(page, 'file', [{ name: 'nope.png', mimeType: 'image/png', buffer: Buffer.from('not an image') }]);
    await runButton(page).click();
    await expect(page.getByText('No image could be converted').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });
});

test.describe('Images to PDF no longer hides a damaged image behind a blank page', () => {
  test('a file that is not an image is refused by name', async ({ page }) => {
    await openTool(page, 'images-png-heic-to-pdf-converter');
    await setFiles(page, 'file', [{ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('definitely not a picture') }]);
    await runButton(page).click();
    await expect(page.getByText(/Image not supported/).first()).toBeVisible();
    await expect(page.getByText(/fake\.png/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });
});

test.describe('Image watermark eraser', () => {
  const W = 300, H = 200;
  const stamp = { x: 222, y: 183, w: 66, h: 12 };

  /** Mean difference between the cleaned picture and the clean gradient, inside the stamp and well outside it. */
  async function measure(page: Page, png: Buffer) {
    return page.evaluate(
      async ([b64, s, w, h]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d')!;
        x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        const st = s as { x: number; y: number; w: number; h: number };
        let inside = 0, n = 0, outsideWrong = 0;
        for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) {
          const i = (yy * c.width + xx) * 4;
          const want = [Math.min(255, 40 + xx), Math.min(255, 60 + yy), 130]; // the canvas holds colours only up to 255
          const diff = Math.abs(d[i] - want[0]) + Math.abs(d[i + 1] - want[1]) + Math.abs(d[i + 2] - want[2]);
          const inStamp = xx >= st.x && xx < st.x + st.w && yy >= st.y && yy < st.y + st.h;
          // the "Bottom right" spot covers x 208-299 and y 178-199 of this 300 x 200 picture; leave a margin around it
          const nearStamp = xx >= 200 && yy >= 170;
          if (inStamp) { inside += diff / 3; n++; } else if (!nearStamp && diff > 0) outsideWrong++;
        }
        return { w: c.width, h: c.height, insideError: inside / n, outsideWrong };
      },
      [png.toString('base64'), stamp, W, H] as const
    );
  }

  test('a quick spot rebuilds the marked area from its surroundings and leaves the rest alone', async ({ page }) => {
    await openTool(page, 'image-watermark-eraser');
    await setFiles(page, 'file', [{ name: 'photo.png', mimeType: 'image/png', buffer: await makeImage(page, { w: W, h: H, gradient: true, stamp }) }]);
    await page.getByRole('button', { name: 'Bottom right' }).click();
    await expect(page.getByText('1 box marked')).toBeVisible();
    const { bytes, name } = await runAndDownload(page);

    expect(name).toBe('photo-cleaned.png');
    const m = await measure(page, bytes);
    expect([m.w, m.h]).toEqual([W, H]);
    expect(m.insideError, 'the black stamp is gone, replaced by something close to the original').toBeLessThan(6);
    expect(m.outsideWrong, 'pixels away from the box are untouched').toBe(0);
  });

  test('drawing a box with the mouse works, and so does removing it', async ({ page }) => {
    await openTool(page, 'image-watermark-eraser');
    await setFiles(page, 'file', [{ name: 'photo.png', mimeType: 'image/png', buffer: await makeImage(page, { w: W, h: H, gradient: true, stamp }) }]);
    const surface = page.locator('[data-region-surface]');
    await surface.scrollIntoViewIfNeeded();
    const box = (await surface.boundingBox())!;
    const at = (fx: number, fy: number) => ({ x: box.x + box.width * fx, y: box.y + box.height * fy });
    const from = at(0.7, 0.89), to = at(0.99, 0.995);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2);
    await page.mouse.move(to.x, to.y);
    await page.mouse.up();
    await expect(page.getByText('1 box marked')).toBeVisible();

    await page.getByRole('button', { name: 'Remove box 1' }).click();
    await expect(page.getByText('Drag across the picture to mark the watermark.')).toBeVisible();

    // draw it again and run
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y);
    await page.mouse.up();
    const { bytes } = await runAndDownload(page);
    expect((await measure(page, bytes)).insideError).toBeLessThan(6);
  });

  test('with nothing marked it says what to do, instead of returning the picture untouched', async ({ page }) => {
    await openTool(page, 'image-watermark-eraser');
    await setFiles(page, 'file', [{ name: 'photo.png', mimeType: 'image/png', buffer: await makeImage(page, { w: W, h: H, gradient: true }) }]);
    await runButton(page).click();
    await expect(page.getByText('Mark the watermark first').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });

  test('before a picture is added there is nothing to draw on, and the page says so', async ({ page }) => {
    await openTool(page, 'image-watermark-eraser');
    await expect(page.getByText('Upload your picture above, then mark the watermark here.')).toBeVisible();
  });
});

test.describe('PDF to PowerPoint', () => {
  const sample = () => fs.readFileSync(fixture('sample-5page.pdf'));
  const slideFiles = (z: Record<string, Buffer>) => Object.keys(z).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));

  test('pictures mode: one slide per page, each holding that page as an image', async ({ page }) => {
    await openTool(page, 'pdf-to-powerpoint-converter');
    await setFiles(page, 'file', [{ name: 'report.pdf', mimeType: 'application/pdf', buffer: sample() }]);
    const { bytes, name } = await runAndDownload(page);

    expect(name).toBe('report.pptx');
    const z = unzip(bytes);
    expect(slideFiles(z)).toHaveLength(5);
    const media = Object.keys(z).filter((n) => n.startsWith('ppt/media/'));
    expect(media).toHaveLength(5);
    for (const m of media) expect([z[m][0], z[m][1]]).toEqual([0xff, 0xd8]); // real page pictures
    for (const s of slideFiles(z)) expect(z[s].toString()).toContain('<p:pic>');
    // the page pictures are not blank: decode one in the browser and look for ink
    const ink = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d')!;
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] < 100) dark++;
      return dark;
    }, z[media[0]].toString('base64'));
    expect(ink).toBeGreaterThan(50);
  });

  test('text mode: the words from the PDF are real, editable text on the slides, nothing cut off', async ({ page }) => {
    const { extractPdfText } = await import('../packages/tool-engines/src/pdf-render');
    const original = (await extractPdfText(new Uint8Array(sample()))).pages;
    const firstWords = original[0].split(/\s+/).filter((w) => w.length > 3).slice(0, 4);
    expect(firstWords.length).toBeGreaterThan(0);

    await openTool(page, 'pdf-to-powerpoint-converter');
    await setFiles(page, 'file', [{ name: 'report.pdf', mimeType: 'application/pdf', buffer: sample() }]);
    await page.getByLabel(/What Goes on Each Slide/).selectOption('text');
    const { bytes } = await runAndDownload(page);
    const z = unzip(bytes);
    const allText = slideFiles(z).map((s) => z[s].toString()).join(' ');
    for (const w of firstWords) expect(allText, `the word "${w}" from page 1`).toContain(w.replace(/&/g, '&amp;'));
    expect(Object.keys(z).filter((n) => n.startsWith('ppt/media/'))).toHaveLength(0); // all text, no pictures
    expect(slideFiles(z).length).toBeGreaterThanOrEqual(5);
  });

  test('text mode keeps a scanned page as a picture instead of dropping it', async ({ page }) => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.addPage([400, 300]).drawText('Typed words on page one', { x: 30, y: 150, size: 18, font });
    const scan = await doc.embedPng(fs.readFileSync(fixture('scanned-page.png')));
    const second = doc.addPage([400, 300]);
    second.drawImage(scan, { x: 0, y: 0, width: 400, height: 300 }); // a page that is only a picture
    const buffer = Buffer.from(await doc.save());

    await openTool(page, 'pdf-to-powerpoint-converter');
    await setFiles(page, 'file', [{ name: 'mixed.pdf', mimeType: 'application/pdf', buffer }]);
    await page.getByLabel(/What Goes on Each Slide/).selectOption('text');
    const { bytes } = await runAndDownload(page);
    const z = unzip(bytes);
    expect(slideFiles(z)).toHaveLength(2);
    expect(z['ppt/slides/slide1.xml'].toString()).toContain('Typed words on page one');
    expect(z['ppt/slides/slide2.xml'].toString()).toContain('<p:pic>');
    await expect(page.getByText(/no selectable text/i).first()).toBeVisible();
  });

  test('4:3 changes the slide shape', async ({ page }) => {
    await openTool(page, 'pdf-to-powerpoint-converter');
    await setFiles(page, 'file', [{ name: 'report.pdf', mimeType: 'application/pdf', buffer: sample() }]);
    await page.getByLabel(/Slide Shape/).selectOption('4:3');
    const { bytes } = await runAndDownload(page);
    expect(unzip(bytes)['ppt/presentation.xml'].toString()).toContain('cx="9144000"');
  });

  test('a file that is not a PDF is refused, with no made-up deck', async ({ page }) => {
    await openTool(page, 'pdf-to-powerpoint-converter');
    await page.locator('#file-input-file').setInputFiles([{ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf, just text') }]);
    await expect(runButton(page)).not.toContainText('Reading');
    await runButton(page).click();
    await expect(page.getByText(/not a PDF|could not be opened|Add a file to continue|doesn.t look like/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });
});

test.describe('PDF logo watermark', () => {
  const MAGENTA = '#ff00ff';

  async function pdfWithPages(rotations: number[]): Promise<Buffer> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    rotations.forEach((r, i) => {
      const p = doc.addPage([400, 300]);
      p.drawText(`Page ${i + 1}`, { x: 20, y: 150, size: 24, font, color: rgb(0, 0, 0) });
      p.setRotation(degrees(r));
    });
    return Buffer.from(await doc.save());
  }

  /** Where the magenta logo shows up when the stamped PDF is drawn by the app's own renderer: as fractions of the page. */
  async function logoBox(page: Page, pdf: Buffer, kind: 'strong' | 'pale' = 'strong') {
    await openTool(page, 'pdf-to-png-converter');
    await setFiles(page, 'file', [{ name: 'stamped.pdf', mimeType: 'application/pdf', buffer: pdf }]);
    const { bytes } = await runAndDownload(page);
    return page.evaluate(async ([b64, which]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d')!;
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) {
        const i = (yy * c.width + xx) * 4;
        const strong = d[i] > 200 && d[i + 1] < 80 && d[i + 2] > 200; // solid magenta
        const pale = d[i] > 235 && d[i + 1] > 170 && d[i + 1] < 235 && d[i + 2] > 235; // magenta seen through at about 20%
        if (which === 'strong' ? strong : pale) { x0 = Math.min(x0, xx); y0 = Math.min(y0, yy); x1 = Math.max(x1, xx); y1 = Math.max(y1, yy); }
      }
      return x1 < 0 ? null : { left: x0 / c.width, right: (x1 + 1) / c.width, top: y0 / c.height, bottom: (y1 + 1) / c.height };
    }, [bytes.toString('base64'), kind] as const);
  }

  async function stamp(page: Page, pdf: Buffer, opts: { position?: string; size?: string; opacity?: string; pages?: string } = {}) {
    await openTool(page, 'pdf-add-image-logo-watermark');
    await setFiles(page, 'file', [{ name: 'doc.pdf', mimeType: 'application/pdf', buffer: pdf }]);
    await setFiles(page, 'logo', [{ name: 'logo.png', mimeType: 'image/png', buffer: await makeImage(page, { w: 100, h: 50, color: MAGENTA }) }]);
    if (opts.position) await page.getByLabel(/Where on the Page/).selectOption(opts.position);
    if (opts.size) await page.getByLabel(/Logo Width/).fill(opts.size);
    if (opts.opacity) await page.getByLabel(/^Opacity/).fill(opts.opacity);
    if (opts.pages) await page.getByLabel(/Which Pages/).selectOption(opts.pages);
    return runAndDownload(page);
  }

  test('stamps the logo you uploaded, in the corner you chose, at the size you chose', async ({ page }) => {
    const { bytes, name } = await stamp(page, await pdfWithPages([0, 0]), { position: 'bottom-right', size: '30', opacity: '100' });
    expect(name).toBe('doc-watermarked.pdf');
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
    const box = (await logoBox(page, bytes))!;
    expect(box, 'the logo is on the page').not.toBeNull();
    expect(box.right - box.left).toBeGreaterThan(0.27); // about 30% of the page wide
    expect(box.right - box.left).toBeLessThan(0.33);
    expect(box.left).toBeGreaterThan(0.6); // in the right...
    expect(box.top).toBeGreaterThan(0.6); // ...bottom corner
    expect((box.bottom - box.top) / (box.right - box.left)).toBeCloseTo((50 / 100) * (400 / 300), 1); // the logo's own shape, not squashed
  });

  test('the logo lands in the same visual corner on pages that are turned', async ({ page }) => {
    for (const rotation of [90, 180, 270]) {
      const { bytes } = await stamp(page, await pdfWithPages([rotation]), { position: 'top-left', size: '25', opacity: '100' });
      const box = (await logoBox(page, bytes))!;
      expect(box, `rotation ${rotation}`).not.toBeNull();
      expect(box.left, `rotation ${rotation}`).toBeLessThan(0.1); // top-left as the reader sees it
      expect(box.top, `rotation ${rotation}`).toBeLessThan(0.15);
      const wide = box.right - box.left;
      expect(wide, `rotation ${rotation} width`).toBeGreaterThan(0.2);
      expect(wide, `rotation ${rotation} width`).toBeLessThan(0.3);
    }
  });

  test('"first page only" stamps only page one', async ({ page }) => {
    const { bytes } = await stamp(page, await pdfWithPages([0, 0, 0]), { position: 'center', size: '50', opacity: '100', pages: 'first' });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(3);
    // a stamped page has the logo among its resources; the others still have none
    const hasLogo = doc.getPages().map((p) => {
      const objects = p.node.Resources()?.lookup(PDFName.of('XObject'));
      return objects instanceof PDFDict && objects.keys().length > 0; // pdf-lib keeps an empty list on every page
    });
    expect(hasLogo).toEqual([true, false, false]);
  });

  test('a low opacity makes the logo see-through: pale pink, not solid magenta', async ({ page }) => {
    const { bytes } = await stamp(page, await pdfWithPages([0]), { position: 'center', size: '50', opacity: '20' });
    expect(await logoBox(page, bytes, 'strong'), 'no solid magenta').toBeNull();
    const pale = (await logoBox(page, bytes, 'pale'))!;
    expect(pale, 'but the logo is there').not.toBeNull();
    expect(pale.left).toBeGreaterThan(0.2); // centred
    expect(pale.right).toBeLessThan(0.8);
  });

  test('asks for the logo when it is missing, and keeps the PDF you chose', async ({ page }) => {
    await openTool(page, 'pdf-add-image-logo-watermark');
    await setFiles(page, 'file', [{ name: 'doc.pdf', mimeType: 'application/pdf', buffer: await pdfWithPages([0]) }]);
    await runButton(page).click();
    await expect(page.getByText('Add your logo').first()).toBeVisible();
    await expect(page.getByText('doc.pdf').first()).toBeVisible(); // still there
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });

  test('choosing a logo does not replace the PDF, and removing the logo keeps the PDF', async ({ page }) => {
    await openTool(page, 'pdf-add-image-logo-watermark');
    await setFiles(page, 'file', [{ name: 'doc.pdf', mimeType: 'application/pdf', buffer: await pdfWithPages([0]) }]);
    await setFiles(page, 'logo', [{ name: 'logo.png', mimeType: 'image/png', buffer: await makeImage(page, { color: MAGENTA }) }]);
    await expect(page.getByText('doc.pdf').first()).toBeVisible();
    await expect(page.getByText('logo.png').first()).toBeVisible();
    await page.getByRole('button', { name: 'Remove' }).last().click();
    await expect(page.getByText('logo.png')).toHaveCount(0);
    await expect(page.getByText('doc.pdf').first()).toBeVisible();
  });

  test('a locked-in sample is never made up: with no PDF at all it asks for one', async ({ page }) => {
    await openTool(page, 'pdf-add-image-logo-watermark');
    await runButton(page).click();
    await expect(page.getByText(/Add a PDF|Add a file to continue/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Download/ })).toHaveCount(0);
  });
});
