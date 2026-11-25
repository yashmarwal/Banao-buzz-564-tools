/**
 * Two PDF tools that used to pretend and now work: PDF to PowerPoint (a real .pptx, written by core/pptx.ts) and
 * the PDF Logo Watermark (stamps the logo you upload, not a fixed line of text). Neither falls back to a sample
 * document: with nothing uploaded they say what is missing.
 */
import { PDFDocument, degrees } from 'pdf-lib';
import { defineTool, ToolUserError } from '../../core/define-tool';
import { renderPdfPages, extractPdfText, getPdfPageInfo } from '../../pdf-render';
import { decodeImage, canvasToBytes, bytesToDataUrl, imageBytesOf } from '../../core/image-canvas-helper';
import { createPptx, splitIntoSlides, type Slide } from '../../core/pptx';

const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const stem = (name: string) => name.replace(/\.[^.\\/]+$/, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'document';
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** The PDF the person chose (bytes and name). */
function pickedPdf(inputs: any, ctx: any): { bytes: Uint8Array; name: string } | null {
  const candidates: any[] = [ctx?.files?.[0], inputs?.__uploadedFiles?.[0], Array.isArray(inputs?.file) ? inputs.file[0] : inputs?.file];
  for (const c of candidates) {
    const bytes = imageBytesOf(c);
    if (bytes && bytes.length > 0) return { bytes, name: typeof c?.name === 'string' && c.name ? c.name : 'document.pdf' };
  }
  return null;
}

function requirePdf(inputs: any, ctx: any): { bytes: Uint8Array; name: string } {
  const pdf = pickedPdf(inputs, ctx);
  if (!pdf) throw new ToolUserError('Add a PDF', 'This tool works on your PDF document.', 'Tap the upload box and choose a PDF.', 'file');
  if (!(pdf.bytes[0] === 0x25 && pdf.bytes[1] === 0x50 && pdf.bytes[2] === 0x44 && pdf.bytes[3] === 0x46)) {
    throw new ToolUserError('That is not a PDF', `"${pdf.name}" does not look like a PDF file.`, 'Choose a file that ends in .pdf.', 'file');
  }
  return pdf;
}

// ---------------------------------------------------------------------------------------------------------------------
// PDF to PowerPoint
// ---------------------------------------------------------------------------------------------------------------------

/** Lines of one PDF page become slide paragraphs: wrapped prose is rejoined, short lines (lists, headings) stay apart. */
export function toParagraphs(pageText: string): string[] {
  const blocks = pageText.split(/\n{2,}/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length > 0);
  return blocks.flatMap((lines) => {
    const average = lines.reduce((s, l) => s + l.length, 0) / lines.length;
    return lines.length > 1 && average >= 55 ? [lines.join(' ')] : lines;
  });
}

export const pdfToPowerPointTool = defineTool({
  id: 'pdf-to-powerpoint-converter',
  slug: 'pdf-to-powerpoint-converter',
  title: 'PDF to PowerPoint Converter',
  summary: 'Turn each page of a PDF into a slide in a real .pptx file: keep the exact look as pictures, or pull the text out to edit.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'mode',
      label: 'What Goes on Each Slide',
      type: 'select',
      defaultValue: 'pictures',
      options: [
        { label: 'The page as a picture (exact look, not editable)', value: 'pictures' },
        { label: 'The page text (editable, layout and images are not kept)', value: 'text' }
      ],
      required: true,
      help: 'Pictures keep fonts, images and layout exactly. Text lets you edit the words in PowerPoint but drops the layout.'
    },
    {
      id: 'aspectRatio',
      label: 'Slide Shape',
      type: 'select',
      defaultValue: '16:9',
      options: [
        { label: 'Widescreen (16:9)', value: '16:9' },
        { label: 'Standard (4:3)', value: '4:3' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Exact look (pictures)', values: { mode: 'pictures', aspectRatio: '16:9' } },
    { label: 'Editable text', values: { mode: 'text', aspectRatio: '16:9' } }
  ],
  async run(inputs, ctx) {
    const pdf = requirePdf(inputs, ctx);
    const textMode = inputs.mode === 'text';
    const widescreen = inputs.aspectRatio !== '4:3';

    let pageCount: number;
    try {
      pageCount = (await getPdfPageInfo(pdf.bytes)).pageCount;
    } catch {
      throw new ToolUserError('This PDF could not be opened', `"${pdf.name}" could not be read. It may be damaged or protected with a password.`, 'Remove the password or try another copy of the file.', 'file');
    }
    if (pageCount > 150) {
      throw new ToolUserError('That PDF is long', `It has ${pageCount} pages. A presentation here can have up to 150 slides.`, 'Split the PDF into smaller parts first with the PDF Splitter.', 'file');
    }

    const slides: Slide[] = [];
    let textSlides = 0;
    let pictureSlides = 0;
    let firstPreview = '';

    // Which pages become pictures: all of them, or (text mode) only the ones with no text to pull out.
    let pictureFor = Array.from({ length: pageCount }, (_, i) => i + 1);
    let pageText: string[] = [];
    if (textMode) {
      ctx?.onProgress?.(0.05, 'Reading the text');
      pageText = (await extractPdfText(pdf.bytes)).pages;
      pictureFor = pictureFor.filter((p) => !(pageText[p - 1] ?? '').trim());
    }

    const rendered = new Map<number, { dataUrl: string; width: number; height: number }>();
    if (pictureFor.length > 0) {
      const pages = await renderPdfPages(
        pdf.bytes,
        { dpi: 130, format: 'jpeg', quality: 0.85, pages: pictureFor, onPage: (done, total) => ctx?.onProgress?.(0.1 + 0.8 * (done / total), `Drawing page ${done} of ${total}`) },
        pdf.name
      );
      for (const p of pages) rendered.set(p.pageNumber, { dataUrl: p.dataUrl, width: p.width, height: p.height });
    }

    for (let page = 1; page <= pageCount; page++) {
      const picture = rendered.get(page);
      if (picture) {
        const bytes = imageBytesOf(picture.dataUrl)!;
        slides.push({ image: bytes, imageSize: { w: picture.width, h: picture.height }, alt: `Page ${page} of ${pdf.name}` });
        pictureSlides++;
        if (!firstPreview) firstPreview = picture.dataUrl;
      } else {
        slides.push(...splitIntoSlides(`Page ${page}`, toParagraphs(pageText[page - 1] ?? '')));
        textSlides++;
      }
    }
    await tick();

    const bytes = createPptx(slides, { widescreen, title: stem(pdf.name) });
    const filename = `${stem(pdf.name)}.pptx`;
    const url = bytesToDataUrl(bytes, PPTX_MIME);

    const details = [
      { label: 'Slides', value: slides.length },
      { label: 'From', value: `${pageCount} PDF page${pageCount === 1 ? '' : 's'}` },
      { label: 'Slide shape', value: widescreen ? 'Widescreen 16:9' : 'Standard 4:3' },
      { label: 'File size', value: formatBytes(bytes.length) }
    ];
    if (textMode) {
      details.push({ label: 'Text slides', value: `${textSlides} page${textSlides === 1 ? '' : 's'} (editable text)` });
      if (pictureSlides > 0) details.push({ label: 'Kept as pictures', value: `${pictureSlides} page${pictureSlides === 1 ? '' : 's'} with no selectable text, such as scans` });
    }

    return {
      title: 'PowerPoint ready',
      headline: `${slides.length} slide${slides.length === 1 ? '' : 's'} from your ${pageCount}-page PDF`,
      badge: '.pptx',
      details,
      preview: firstPreview ? { type: 'image', dataUrl: firstPreview } : undefined,
      download: { filename, mimeType: PPTX_MIME, content: url },
      files: [{ name: filename, mimeType: PPTX_MIME, dataUrl: url }],
      copyText: `Turned ${pdf.name} into a ${slides.length}-slide PowerPoint.`
    };
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// PDF Image / Logo Watermark
// ---------------------------------------------------------------------------------------------------------------------
export type LogoPosition = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface LogoPlacement {
  /** Where pdf-lib should anchor the image (its bottom-left, in the page's own coordinates). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Counter-clockwise degrees, so the logo appears upright however the page is turned for display. */
  rotate: number;
}

/**
 * Where a logo goes on a page, as the reader sees it. A page marked "rotated 90" is stored sideways and turned for
 * display, so a "bottom-right" mark has to be worked out on the displayed page and then mapped back to stored space.
 */
export function placeLogo(
  crop: { x: number; y: number; width: number; height: number },
  pageRotation: number,
  logoAspect: number,
  sizePercent: number,
  position: LogoPosition,
  marginRatio = 0.04
): LogoPlacement {
  const r = (((Math.round(pageRotation / 90) * 90) % 360) + 360) % 360;
  const W = crop.width, H = crop.height;
  const vw = r === 90 || r === 270 ? H : W; // the page as displayed
  const vh = r === 90 || r === 270 ? W : H;
  let width = (clamp(sizePercent, 1, 100) / 100) * vw;
  let height = width * logoAspect;
  if (height > vh * 0.9) { height = vh * 0.9; width = height / logoAspect; }
  const m = marginRatio * Math.min(vw, vh);
  const u0 = position === 'center' ? (vw - width) / 2 : position.endsWith('left') ? m : vw - width - m;
  const v0 = position === 'center' ? (vh - height) / 2 : position.startsWith('top') ? vh - height - m : m;
  let x: number, y: number;
  if (r === 90) { x = crop.x + W - v0; y = crop.y + u0; }
  else if (r === 180) { x = crop.x + W - u0; y = crop.y + H - v0; }
  else if (r === 270) { x = crop.x + v0; y = crop.y + H - u0; }
  else { x = crop.x + u0; y = crop.y + v0; }
  return { x, y, width, height, rotate: r };
}

export const pdfImageWatermarkTool = defineTool({
  id: 'pdf-add-image-logo-watermark',
  slug: 'pdf-add-image-logo-watermark',
  title: 'PDF Logo Watermark',
  summary: 'Stamp your own logo or picture onto every page of a PDF, with the size, position and see-through level you choose.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      // Declared here (not left to the automatic box) because this tool takes two files: the PDF and the logo.
      id: 'file',
      label: 'Upload PDF',
      type: 'file',
      accept: 'application/pdf,.pdf',
      required: false,
      help: 'The document to stamp. It stays on your device.'
    },
    {
      id: 'logo',
      label: 'Upload Logo or Picture',
      type: 'file',
      accept: 'image/*,.png,.jpg,.jpeg,.webp,.gif',
      required: false,
      help: 'A PNG with a see-through background looks best.'
    },
    {
      id: 'position',
      label: 'Where on the Page',
      type: 'select',
      defaultValue: 'bottom-right',
      options: [
        { label: 'Bottom right', value: 'bottom-right' },
        { label: 'Bottom left', value: 'bottom-left' },
        { label: 'Top right', value: 'top-right' },
        { label: 'Top left', value: 'top-left' },
        { label: 'Centre of the page', value: 'center' }
      ],
      required: true
    },
    {
      id: 'sizePercent',
      label: 'Logo Width',
      type: 'number',
      defaultValue: 20,
      min: 5,
      max: 100,
      step: 5,
      unit: '% of page',
      required: true
    },
    {
      id: 'opacityPercent',
      label: 'Opacity',
      type: 'number',
      defaultValue: 60,
      min: 5,
      max: 100,
      step: 5,
      unit: '%',
      required: true,
      help: '100% is solid. Lower is more see-through, good for a centred watermark.'
    },
    {
      id: 'pages',
      label: 'Which Pages',
      type: 'select',
      defaultValue: 'all',
      options: [
        { label: 'Every page', value: 'all' },
        { label: 'First page only', value: 'first' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Corner logo', values: { position: 'bottom-right', sizePercent: 20, opacityPercent: 80, pages: 'all' } },
    { label: 'Centred faint watermark', values: { position: 'center', sizePercent: 55, opacityPercent: 20, pages: 'all' } }
  ],
  async run(inputs, ctx) {
    const pdf = requirePdf(inputs, ctx);
    const logoBytes = imageBytesOf(Array.isArray(inputs.logo) ? inputs.logo[0] : inputs.logo);
    if (!logoBytes || logoBytes.length === 0) {
      throw new ToolUserError('Add your logo', 'There is no logo or picture to stamp yet.', 'Upload the logo in the second box, then run the tool again.', 'logo');
    }

    // The browser reads the logo and hands back a clean PNG (keeping any see-through parts); pdf-lib never sees the raw file.
    const logo = await decodeImage(logoBytes, 'your logo');
    const longest = Math.max(logo.width, logo.height);
    const shrink = longest > 1600 ? 1600 / longest : 1;
    const lw = Math.max(1, Math.round(logo.width * shrink));
    const lh = Math.max(1, Math.round(logo.height * shrink));
    const canvas = document.createElement('canvas');
    canvas.width = lw;
    canvas.height = lh;
    const c2d = canvas.getContext('2d');
    if (!c2d) throw new ToolUserError('Your browser cannot edit images', 'The drawing surface needed to read the logo is not available.', 'Try a current version of Chrome, Edge, Firefox or Safari.');
    c2d.drawImage(logo.img, 0, 0, lw, lh);
    const logoPng = await canvasToBytes(canvas, 'image/png');

    let doc: PDFDocument;
    try {
      doc = await PDFDocument.load(pdf.bytes);
    } catch (err: any) {
      const locked = /encrypt/i.test(String(err?.message));
      throw new ToolUserError(locked ? 'This PDF is password-protected' : 'This PDF could not be opened', locked ? `"${pdf.name}" is locked, so a watermark cannot be added.` : `"${pdf.name}" could not be read. It may be damaged.`, locked ? 'Remove the password and try again.' : 'Try another copy of the file.', 'file');
    }
    const image = await doc.embedPng(logoPng);

    const position = (['center', 'top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(inputs.position) ? inputs.position : 'bottom-right') as LogoPosition;
    const sizePercent = clamp(Number(inputs.sizePercent) || 20, 5, 100);
    const opacity = clamp(Number(inputs.opacityPercent) || 60, 5, 100) / 100;
    const pages = doc.getPages();
    const target = inputs.pages === 'first' ? pages.slice(0, 1) : pages;

    for (const page of target) {
      const box = page.getCropBox();
      const spot = placeLogo(box, page.getRotation().angle, lh / lw, sizePercent, position);
      page.drawImage(image, { x: spot.x, y: spot.y, width: spot.width, height: spot.height, rotate: degrees(spot.rotate), opacity });
    }

    const bytes = await doc.save();
    const filename = `${stem(pdf.name)}-watermarked.pdf`;
    const url = bytesToDataUrl(bytes, 'application/pdf');

    return {
      title: 'Logo added',
      headline: `Stamped your logo on ${target.length} page${target.length === 1 ? '' : 's'}`,
      badge: 'Watermarked',
      details: [
        { label: 'Pages stamped', value: `${target.length} of ${pages.length}` },
        { label: 'Position', value: position.replace('-', ' ') },
        { label: 'Logo width', value: `${sizePercent}% of the page` },
        { label: 'Opacity', value: `${Math.round(opacity * 100)}%` },
        { label: 'File size', value: formatBytes(bytes.length) }
      ],
      download: { filename, mimeType: 'application/pdf', content: url },
      files: [{ name: filename, mimeType: 'application/pdf', dataUrl: url }],
      copyText: `Added a logo watermark to ${target.length} page${target.length === 1 ? '' : 's'} of ${pdf.name}.`
    };
  }
});
