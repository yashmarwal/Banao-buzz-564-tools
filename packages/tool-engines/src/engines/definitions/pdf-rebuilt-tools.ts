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
    if (pageCount > 400) {
      throw new ToolUserError('That PDF is long', `It has ${pageCount} pages. A presentation here can have up to 400 slides.`, 'Split the PDF into smaller parts first with the PDF Splitter.', 'file');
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

    // Each page is turned into its picture bytes the moment it is drawn, and the text form of it is thrown away, so a
    // long PDF holds one copy of each page and not two.
    const rendered = new Map<number, { bytes: Uint8Array; width: number; height: number }>();
    if (pictureFor.length > 0) {
      await renderPdfPages(
        pdf.bytes,
        {
          dpi: 130,
          format: 'jpeg',
          quality: 0.85,
          pages: pictureFor,
          onPage: (done, total) => ctx?.onProgress?.(0.1 + 0.8 * (done / total), `Drawing page ${done} of ${total}`),
          onRendered: (p) => {
            rendered.set(p.pageNumber, { bytes: imageBytesOf(p.dataUrl)!, width: p.width, height: p.height });
            if (!firstPreview) firstPreview = p.dataUrl;
          }
        },
        pdf.name
      );
    }

    for (let page = 1; page <= pageCount; page++) {
      const picture = rendered.get(page);
      if (picture) {
        slides.push({ image: picture.bytes, imageSize: { w: picture.width, h: picture.height }, alt: `Page ${page} of ${pdf.name}` });
        pictureSlides++;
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

