import { test, expect, type Page } from '@playwright/test';
import { PDFDocument, PDFName, PDFRawStream, StandardFonts, decodePDFRawStream } from 'pdf-lib';
import fs from 'node:fs';

/**
 * The PDF editor, in a real browser: a real mouse on the real canvas, and the PDF that is saved is opened and read back.
 * Needs a production build made with NEXT_PUBLIC_E2E_AUTH_BYPASS=1 (see playwright.config.ts).
 */
test.use({ viewport: { width: 1280, height: 900 } });

const PAGE_W = 400;
const PAGE_H = 600;

async function samplePdf(pages = 2): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i += 1) {
    const p = doc.addPage([PAGE_W, PAGE_H]);
    p.drawText(`Page ${i + 1} account number 4455`, { x: 40, y: 500, size: 16, font });
    p.drawText('Private: salary 90000', { x: 40, y: 460, size: 16, font });
  }
  return Buffer.from(await doc.save());
}

async function openEditor(page: Page, pdf?: Buffer) {
  await page.goto('/tool/pdf-editor');
  await page.getByLabel('PDF file').setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer: pdf ?? (await samplePdf()) });
  await expect(page.getByText(/^Page 1 of \d+$/)).toBeVisible();
  await expect(page.getByTestId('pdf-page')).toBeVisible();
  await settled(page);
}

/** Wait until the page has stopped changing size (the first draw, then any re-fit). */
async function settled(page: Page) {
  let last = '';
  let same = 0;
  await expect.poll(async () => {
    const b = await page.getByTestId('pdf-page').boundingBox();
    const now = b ? `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.x)},${Math.round(b.y)}` : '';
    same = now === last ? same + 1 : 0;
    last = now;
    return same;
  }, { intervals: [150], timeout: 10000 }).toBeGreaterThanOrEqual(3);
}

/** A point on the page, in PDF points from the top-left, as a point on the screen. */
async function at(page: Page, px: number, py: number) {
  await page.getByTestId('pdf-page').scrollIntoViewIfNeeded();
  const b = (await page.getByTestId('pdf-page').boundingBox())!;
  const k = b.width / PAGE_W;
  return { x: b.x + px * k, y: b.y + py * k, k };
}

async function dragOnPage(page: Page, from: [number, number], to: [number, number], opts: { alt?: boolean } = {}) {
  const a = await at(page, from[0], from[1]);
  const b = await at(page, to[0], to[1]);
  if (opts.alt) await page.keyboard.down('Alt');
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
  if (opts.alt) await page.keyboard.up('Alt');
}

async function clickPage(page: Page, px: number, py: number) {
  const p = await at(page, px, py);
  await page.mouse.click(p.x, p.y);
}

async function save(page: Page): Promise<Buffer> {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF', exact: true }).click()]);
  return fs.readFileSync((await d.path())!);
}

async function pageTexts(bytes: Buffer): Promise<string[]> {
  const { extractPdfText } = await import('../packages/tool-engines/src/pdf-render');
  return (await extractPdfText(new Uint8Array(bytes))).pages;
}

async function streams(bytes: Buffer): Promise<string> {
  const doc = await PDFDocument.load(bytes);
  const out: string[] = [];
  for (const [, o] of doc.context.enumerateIndirectObjects()) {
    if (o instanceof PDFRawStream) out.push(`${o.dict}\n${Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')}`);
    else out.push(String(o));
  }
  return out.join('\n');
}

const imageCount = async (bytes: Buffer) => {
  const doc = await PDFDocument.load(bytes);
  let n = 0;
  for (const [, o] of doc.context.enumerateIndirectObjects()) if (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype'))?.toString() === '/Image') n += 1;
  return n;
};

const tool = (page: Page, name: string) => page.getByRole('toolbar', { name: 'PDF editing tools' }).getByRole('button', { name, exact: true });
const layers = (page: Page) => page.getByRole('list', { name: 'Layers on this page' }).getByRole('button');

async function addText(page: Page, words: string, px = 100, py = 200) {
  await tool(page, 'Text').click();
  await clickPage(page, px, py);
  const box = page.getByRole('textbox', { name: 'Text', exact: true });
  await expect(box).toBeVisible();
  await box.fill(words);
}

/* ------------------------------------------------------------------------------------------------------------- */

test('opens a PDF, draws its pages, and moves between them', async ({ page }) => {
  await openEditor(page);
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  // the page is really painted (not a blank white canvas)
  await expect.poll(() => page.getByTestId('pdf-page').evaluate((el) => {
    const base = el.previousElementSibling as HTMLCanvasElement;
    const d = base.getContext('2d')!.getImageData(0, 0, base.width, base.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n += 1;
    return n;
  })).toBeGreaterThan(200);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

test('text: place it, type, choose opacity, drag it somewhere else, save, and it is in the file where it was put, at that opacity', async ({ page }) => {
  await openEditor(page);
  await addText(page, 'Approved');
  await page.getByLabel('Opacity').fill('50');
  await expect(page.getByLabel('Opacity')).toHaveValue('50');

  const x0 = Number(await page.getByLabel('X (pt)').inputValue());
  const y0 = Number(await page.getByLabel('Y (pt)').inputValue());
  await dragOnPage(page, [x0 + 12, y0 + 10], [x0 + 92, y0 + 50], { alt: true }); // alt: no snapping
  const x1 = Number(await page.getByLabel('X (pt)').inputValue());
  const y1 = Number(await page.getByLabel('Y (pt)').inputValue());
  expect(x1 - x0).toBeGreaterThan(70);
  expect(x1 - x0).toBeLessThan(90);
  expect(y1 - y0).toBeGreaterThan(30);

  const out = await save(page);
  const [p1, p2] = await pageTexts(out);
  expect(p1).toContain('Approved');
  expect(p2).not.toContain('Approved');
  const raw = await streams(out);
  expect(raw).toMatch(/\/ca\s+0\.5\b/);
  // the text's left edge in the file is the X the screen showed (the PDF's own units, same left edge)
  const hex = Buffer.from('Approved').toString('hex').toUpperCase();
  const tm = new RegExp('1 0 0 1 ([\\d.]+) ([\\d.]+) Tm\\s*\\n<' + hex + '> Tj').exec(raw.replace(/\r/g, ''));
  expect(tm).not.toBeNull();
  expect(Math.abs(Number(tm![1]) - x1)).toBeLessThan(1.5);
});

test('the controls change what is selected: colour, size, font, rotation, exact position', async ({ page }) => {
  await openEditor(page);
  await addText(page, 'Styled');
  await page.getByLabel('Size (pt)').fill('40');
  await page.getByLabel('Font').selectOption('Times');
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.getByLabel('Rotation').fill('20');
  await page.getByLabel('X (pt)').fill('60');
  await page.getByLabel('Y (pt)').fill('120');
  await page.getByRole('button', { name: 'Text colour #dc2626' }).click();
  const out = await save(page);
  const raw = await streams(out);
  expect(raw).toMatch(/Times-Bold|TimesRomanBold/);
  expect(raw).toMatch(/\/F[^\n]* 40 Tf|40 Tf/);
  expect(raw).toMatch(/0\.8\d* 0\.1\d* 0\.1\d* rg/); // #dc2626
  expect(raw).toMatch(/0\.93\d* -?0\.34\d* -?0\.34\d* 0\.93\d* /); // turned 20 degrees
  expect((await pageTexts(out))[0]).toContain('Styled');
});

test('highlight: drag a box, pick its colour and opacity, and the file has a true multiply highlight', async ({ page }) => {
  await openEditor(page);
  await tool(page, 'Highlight').click();
  await dragOnPage(page, [38, 84], [300, 104]);
  await expect(layers(page)).toHaveCount(1);
  await expect(page.getByLabel('Style')).toHaveValue('highlight');
  await page.getByLabel('Opacity').fill('30');
  const out = await save(page);
  const raw = await streams(out);
  expect(raw).toMatch(/\/BM\s*\/Multiply/);
  expect(raw).toMatch(/\/ca\s+0\.3\b/);
  expect((await pageTexts(out))[0]).toContain('account number 4455'); // the words underneath are untouched
});

test('black out: the text under the box is gone for good, other pages keep theirs', async ({ page }) => {
  await openEditor(page);
  // the first line sits near the top, at y = 600 - 500 - ~12 = ~88 on screen
  await tool(page, 'Black out').click();
  await dragOnPage(page, [30, 70], [330, 130]);
  await expect(page.getByText(/saved as pictures/i).first()).toBeVisible();
  const out = await save(page);
  const [p1, p2] = await pageTexts(out);
  expect(p1.replace(/\s/g, '')).toBe(''); // not even the part outside the box can be selected: the page is a picture
  expect(p2).toContain('Page 2');
  expect(await imageCount(out)).toBeGreaterThanOrEqual(1);
  const doc = await PDFDocument.load(out);
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getPage(0).getSize()).toEqual({ width: PAGE_W, height: PAGE_H });
  // text in a PDF is stored as hex: the words from the blacked-out page are nowhere in the file, those of the other page still are
  const raw = (await streams(out)).toUpperCase();
  const hexOf = (t: string) => Buffer.from(t).toString('hex').toUpperCase();
  expect(raw.includes(hexOf('Page 1 account'))).toBe(false);
  expect(raw.includes(hexOf('Page 2 account'))).toBe(true);
});

test('find words: every match across the pages can be highlighted or blacked out in one go', async ({ page }) => {
  await openEditor(page);
  await page.getByLabel('Find words in the PDF').fill('4455');
  await page.getByRole('button', { name: 'Find' }).click();
  await expect(page.getByText(/2 matches on 2 pages/)).toBeVisible();
  await page.getByRole('button', { name: 'Black out all' }).click();
  await expect(layers(page)).toHaveCount(1); // one on this page
  const out = await save(page);
  const [p1, p2] = await pageTexts(out);
  expect(p1.replace(/\s/g, '')).toBe('');
  expect(p2.replace(/\s/g, '')).toBe('');
  expect(await imageCount(out)).toBe(2);
});

test('sign: draw a signature on the pad and it is placed on the page as a picture', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Make your signature' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Use this signature' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Draw your signature first'); // nothing drawn yet
  const pad = dialog.getByLabel('Signature pad: draw here');
  const b = (await pad.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.15, b.y + b.height * 0.6);
  await page.mouse.down();
  for (let i = 1; i <= 24; i += 1) await page.mouse.move(b.x + b.width * (0.15 + i * 0.03), b.y + b.height * (0.5 + 0.3 * Math.sin(i / 2)));
  await page.mouse.up();
  await dialog.getByRole('button', { name: 'Use this signature' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(layers(page)).toHaveCount(1);
  await expect(layers(page).first()).toContainText('Signature');
  await page.getByLabel('Opacity').fill('90');
  const out = await save(page);
  expect(await imageCount(out)).toBeGreaterThanOrEqual(1); // the picture (and its transparency layer)
  expect(await streams(out)).toMatch(/\/SMask/); // a signature keeps its see-through background
});

test('sign: a typed signature works too', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: 'Sign', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Make your signature' });
  await dialog.getByRole('tab', { name: 'Type' }).click();
  await dialog.getByLabel('Your name').fill('Asha Rao');
  await dialog.getByRole('button', { name: 'Use this signature' }).click();
  await expect(layers(page).first()).toContainText('Signature');
});

test('watermark: a text watermark is on every page, and can be limited to chosen pages and tiled', async ({ page }) => {
  await openEditor(page, await samplePdf(3));
  await page.getByRole('button', { name: 'Text watermark' }).click();
  await expect(layers(page).first()).toContainText('CONFIDENTIAL');
  let out = await save(page);
  for (const t of await pageTexts(out)) expect(t).toContain('CONFIDENTIAL');

  await page.getByLabel('Show on').selectOption('custom');
  await page.getByLabel(/^Pages \(for example/).fill('1,3');
  out = await save(page);
  const texts = await pageTexts(out);
  expect([texts[0], texts[1], texts[2]].map((t) => t.includes('CONFIDENTIAL'))).toEqual([true, false, true]);

  await page.getByLabel('Pages (for example 1,3,5-8)').fill('9');
  await expect(page.getByRole('alert').filter({ hasText: 'Use page numbers from 1 to 3' })).toBeVisible();

  await page.getByLabel('Show on').selectOption('all');
  await page.getByLabel('Tile it across the whole page').check();
  out = await save(page);
  const tiled = (await pageTexts(out))[0].split('CONFIDENTIAL').length - 1;
  expect(tiled).toBeGreaterThan(1); // more than the single copy it was before tiling
});

test('logo: a picture keeps its proportions when resized by number, and a logo watermark repeats on every page', async ({ page }) => {
  await openEditor(page);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 200; c.height = 100;
    const x = c.getContext('2d')!; x.fillStyle = '#ff00ff'; x.fillRect(0, 0, 200, 100);
    return c.toDataURL('image/png').split(',')[1];
  });
  const file = { name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') };
  await page.getByLabel('Logo or picture file').setInputFiles(file);
  await expect(layers(page).first()).toContainText('Logo');
  await page.getByLabel('Width (pt)').fill('100');
  await expect(page.getByLabel('Height (pt)')).toHaveValue('50'); // 2:1 kept
  await page.getByLabel('Opacity').fill('40');
  await page.getByLabel('Logo watermark file').setInputFiles(file);
  const out = await save(page);
  const raw = await streams(out);
  expect((raw.match(/ Do\b/g) ?? []).length).toBeGreaterThanOrEqual(2); // the logo and the watermark picture, both drawn (the same file is stored once)
  expect(raw).toMatch(/\/ca\s+0\.4\b/);
  expect(raw).toMatch(/\b100 0 0 50\b/);
});

test('arrange: select from the layers list, nudge with the keys, undo and redo, delete', async ({ page }) => {
  await openEditor(page);
  await addText(page, 'One', 80, 150);
  await addText(page, 'Two', 80, 250);
  await expect(layers(page)).toHaveCount(2);
  await layers(page).filter({ hasText: 'One' }).click();
  const x = Number(await page.getByLabel('X (pt)').inputValue());
  await page.getByTestId('pdf-page').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  expect(Number(await page.getByLabel('X (pt)').inputValue())).toBeCloseTo(x + 11, 1);
  await page.keyboard.press('Delete');
  await expect(layers(page)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(layers(page)).toHaveCount(2);
  await page.keyboard.press('Control+Shift+z');
  await expect(layers(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(layers(page)).toHaveCount(2);
  // reorder and lock
  await layers(page).filter({ hasText: 'One' }).click();
  await page.getByRole('button', { name: 'Bring to front' }).click();
  await expect(layers(page).first()).toContainText('One'); // the list shows the top one first
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByRole('button', { name: 'Locked', exact: true })).toBeVisible();
});

test('a file that is not a PDF, or is damaged, gets a clear message and nothing breaks', async ({ page }) => {
  await page.goto('/tool/pdf-editor');
  await page.getByLabel('PDF file').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByRole('alert').filter({ hasText: 'Please choose a PDF file' })).toBeVisible();
  await page.getByLabel('PDF file').setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\nthis is not really a pdf') });
  await expect(page.locator('p[role="alert"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose a PDF' })).toBeVisible(); // still able to try again
});

test('the five old tools\' addresses go to the editor', async ({ page, request }) => {
  for (const slug of ['pdf-e-signature-pad', 'pdf-add-text-watermark', 'pdf-add-image-logo-watermark', 'pdf-highlighter-underline-strikethrough', 'pdf-true-text-redactor']) {
    const res = await request.get(`/tool/${slug}`, { maxRedirects: 0 });
    expect(res.status(), slug).toBe(308);
    expect(res.headers().location).toContain('/tool/pdf-editor');
  }
  await page.goto('/tool/pdf-true-text-redactor');
  await expect(page).toHaveURL(/\/tool\/pdf-editor$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('PDF Editor');
  await expect(page.getByRole('button', { name: 'Choose a PDF' })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

  test('the editor fits the screen, and a tap places text that can be styled', async ({ page }) => {
    await openEditor(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - (window.visualViewport?.width ?? innerWidth))).toBeLessThanOrEqual(1);
    await tool(page, 'Text').tap();
    const p = await at(page, 120, 220);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Text', exact: true }).fill('From a phone');
    await page.getByLabel('Opacity').fill('60');
    for (const name of ['Text', 'Highlight', 'Black out']) {
      const box = (await tool(page, name).boundingBox())!;
      expect(box.height, name).toBeGreaterThanOrEqual(44);
    }
    const out = await save(page);
    expect((await pageTexts(out))[0]).toContain('From a phone');
  });
});
