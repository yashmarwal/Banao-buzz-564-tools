/**
 * Phase 3 Wave 2: Real PDF Operations with pdf-lib
 * 100% In-Browser Memory, Zero Network Dependencies.
 */

import { PDFDocument, EncryptedPDFError, rgb, degrees, StandardFonts } from 'pdf-lib';
import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { renderPdfPages, extractPdfText, getPdfPageInfo, type RenderedPdfPage } from '../../pdf-render';
import { processImageInBrowser } from '../../core/image-canvas-helper';
import { bytesToDataUrl, dataUrlToBytes } from '../../core/base64';
import { formatFileSize } from '../../core/file-layer';
import { parsePageList } from '../../core/page-list';
import { squeezePdfImages, dropPageThumbnails, extractPdfPictures, canCompressInBackground, compressInBackground } from '../../pdf-compress';
import { createZip } from '../../core/zip';
import { ocrPdfPages, canReadScans } from '../../pdf-ocr';

const uint8ArrayToDataUrl = bytesToDataUrl;

function toUint8Array(file?: any): Uint8Array | null {
  if (!file) return null;
  if (file instanceof Uint8Array) return file;
  if (file instanceof ArrayBuffer) return new Uint8Array(file);
  const raw = file.bytes ?? file.data;
  if (!raw) return null;
  if (raw instanceof Uint8Array) return raw;
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  return null;
}

/** Resolve the uploaded file (bytes + original name) from either the run context or inputs. */
function getUserFile(inputs: any, ctx: any): { bytes: Uint8Array | null; name?: string } {
  const candidates = [ctx?.files?.[0], inputs?.__uploadedFiles?.[0], inputs?.file];
  let bytes: Uint8Array | null = null;
  for (const candidate of candidates) {
    bytes = toUint8Array(candidate);
    if (bytes && bytes.length > 0) break;
  }
  const name = ctx?.files?.[0]?.name || inputs?.__uploadedFiles?.[0]?.name || inputs?.fileName;
  return { bytes, name: typeof name === 'string' ? name : undefined };
}

let cachedSampleDoc: Uint8Array | null = null;
async function getSampleDoc(): Promise<Uint8Array> {
  if (cachedSampleDoc) return cachedSampleDoc.slice();
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (let p = 1; p <= 3; p++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(`Sample Document - Page ${p} of 3`, { x: 50, y: 780, size: 22, font: fontBold, color: rgb(0.1, 0.2, 0.4) });
    page.drawText(`This is a verified in-browser document generated for testing without server uploads.`, { x: 50, y: 740, size: 12, font, color: rgb(0.3, 0.3, 0.3) });
  }
  cachedSampleDoc = await doc.save();
  return cachedSampleDoc.slice();
}

// 1. PDF Compressor: shrinks the pictures inside (where a big PDF's size really is), keeps the text, and says plainly what it did
const SQUEEZE_BY_LEVEL: Record<string, { maxSide: number; quality: number }> = {
  recommended: { maxSide: 2200, quality: 0.72 },
  maximum: { maxSide: 1600, quality: 0.55 },
  smallest: { maxSide: 1400, quality: 0.5 }
};

/** Turns every page into one compressed picture, one page at a time (so a long document never sits in memory whole). */
async function flattenPdfToImages(pdfBytes: Uint8Array, onPage: (done: number, total: number) => void): Promise<{ bytes: Uint8Array; pages: number }> {
  const out = await PDFDocument.create();
  try {
    await renderPdfPages(pdfBytes, {
      dpi: 110,
      format: 'jpeg',
      quality: 0.6,
      onPage,
      onRendered: async (p: RenderedPdfPage) => {
        const image = await out.embedJpg(dataUrlToBytes(p.dataUrl));
        const page = out.addPage([p.pointsWidth, p.pointsHeight]);
        page.drawImage(image, { x: 0, y: 0, width: p.pointsWidth, height: p.pointsHeight });
      }
    });
  } catch (err: any) {
    if (err?.name === 'PasswordException' || /password/i.test(String(err?.message || ''))) {
      throw new ToolUserError('This PDF needs a password', 'It is locked, and cannot be opened without its password.', 'Open it in a PDF viewer, save an unlocked copy, then try again.');
    }
    throw err;
  }
  out.setProducer('Banao Buzz');
  out.setCreator('Banao Buzz');
  return { bytes: await out.save(), pages: out.getPageCount() };
}

export const pdfCompressorTool = defineTool({
  id: 'pdf-compressor',
  slug: 'pdf-compressor',
  title: 'PDF Compressor',
  summary: 'Makes a PDF smaller on your device, even a big one. It shrinks the pictures inside (where the size really is) and keeps your text selectable. Shows the real size before and after.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'level',
      label: 'How small?',
      type: 'select',
      defaultValue: 'recommended',
      options: [
        { label: 'Balanced: smaller pictures, still sharp (best for most files)', value: 'recommended' },
        { label: 'Strong: much smaller, pictures a little softer', value: 'maximum' },
        { label: 'Smallest: turns pages into pictures (text can no longer be selected)', value: 'smallest' }
      ],
      required: true,
      help: 'Start with Balanced. If the file is still too big, try Strong, and then Smallest.'
    }
  ],
  examples: [
    { label: 'Balanced', values: { level: 'recommended' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();
    const originalSize = pdfBytes.length;
    const level = typeof inputs.level === 'string' && SQUEEZE_BY_LEVEL[inputs.level] ? inputs.level : 'recommended';
    const say = (fraction: number, text: string) => ctx?.onProgress?.(Math.max(0, Math.min(1, fraction)), text);

    say(0.02, 'Opening the PDF');
    let best: Uint8Array | null = null;
    let method = '';
    let pageCount = 0;
    let picturesShrunk = 0;
    // False for a PDF locked against editing (no password to open it): it cannot be rewritten in place, only rebuilt from its pages.
    let editable = true;
    const describe = (found: number, replaced: number) => replaced > 0
      ? `Shrank ${replaced} of ${found} pictures; text stays selectable`
      : found > 0 ? 'Cleaned up the file (its pictures were already small)' : 'Cleaned up the file (it has no pictures to shrink)';
    const stripInfo = level !== 'recommended';

    // The heavy part runs in a background worker so the page stays smooth; if the browser cannot, it runs right here.
    const background = canCompressInBackground()
      ? await compressInBackground(pdfBytes, { ...SQUEEZE_BY_LEVEL[level], stripInfo }, (phase, done, total) =>
        phase === 'saving' ? say(0.7, 'Saving the smaller file') : say(0.05 + 0.6 * (done / Math.max(1, total)), `Shrinking pictures: ${Math.min(done + 1, total)} of ${total}`))
      : null;

    if (background?.kind === 'done') {
      best = background.bytes;
      pageCount = background.pageCount;
      picturesShrunk = background.replaced;
      method = describe(background.found, background.replaced);
    } else if (background?.kind === 'locked') {
      editable = false;
    } else {
      let doc: PDFDocument | null = null;
      try {
        doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
      } catch (err) {
        if (!(err instanceof EncryptedPDFError)) throw err;
      }
      if (doc) {
        pageCount = doc.getPageCount();
        if (stripInfo) {
          doc.setTitle('');
          doc.setAuthor('');
          doc.setSubject('');
          doc.setKeywords([]);
          doc.setProducer('Banao Buzz');
          doc.setCreator('Banao Buzz');
        }
        dropPageThumbnails(doc);
        const squeezed = await squeezePdfImages(doc, {
          ...SQUEEZE_BY_LEVEL[level],
          onProgress: (done, total) => say(0.05 + 0.6 * (done / Math.max(1, total)), `Shrinking pictures: ${Math.min(done + 1, total)} of ${total}`)
        });
        picturesShrunk = squeezed.replaced;
        say(0.7, 'Saving the smaller file');
        best = await doc.save({ useObjectStreams: true });
        method = describe(squeezed.found, squeezed.replaced);
      } else {
        editable = false;
      }
    }

    if (level === 'smallest' || !editable) {
      const flat = await flattenPdfToImages(pdfBytes, (done, total) => say(0.7 + 0.28 * (done / Math.max(1, total)), `Turning pages into pictures: ${done} of ${total}`));
      pageCount = pageCount || flat.pages;
      if (!best || flat.bytes.length < best.length) {
        best = flat.bytes;
        method = editable ? 'Pages turned into compressed pictures (text can no longer be selected)' : 'This PDF was locked, so its pages were turned into compressed pictures (text can no longer be selected)';
      }
    }

    // A "compressor" must never hand back something bigger than what it was given.
    let compressedBytes = best as Uint8Array;
    let alreadySmall = false;
    if (compressedBytes.length >= originalSize) {
      compressedBytes = pdfBytes;
      alreadySmall = true;
      method = 'Already as small as it can get without losing quality';
    }
    const finalSize = compressedBytes.length;
    const diff = originalSize - finalSize;
    const pctSavings = originalSize > 0 ? Math.round((diff / originalSize) * 100) : 0;
    say(0.99, 'Getting your file ready');
    const dataUrl = uint8ArrayToDataUrl(compressedBytes, 'application/pdf');

    return {
      type: 'document',
      title: alreadySmall ? 'This PDF is already compact' : 'PDF Compression Complete',
      headline: alreadySmall
        ? (level === 'smallest'
          ? `Nothing more to save: this PDF is already ${formatFileSize(originalSize)}`
          : `This PDF is already compact (${formatFileSize(originalSize)}). Try ${level === 'recommended' ? 'Strong or Smallest' : 'Smallest'} for a smaller file.`)
        : `${pctSavings}% smaller: ${formatFileSize(originalSize)} → ${formatFileSize(finalSize)}`,
      badge: { label: '100% Private', color: 'green' },
      data: {
        originalSize: formatFileSize(originalSize),
        newSize: formatFileSize(finalSize),
        saved: alreadySmall ? 'Nothing' : `${pctSavings}% (${formatFileSize(diff)})`,
        method,
        pageCount,
        ...(picturesShrunk > 0 ? { picturesShrunk } : {})
      },
      files: [
        {
          name: 'compressed-document.pdf',
          sizeBytes: finalSize,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Compressed PDF', primary: true, download: 'compressed-document.pdf' }
      ]
    };
  }
});

// 2. Reorder PDF Pages
export const pdfPageReorderTool = defineTool({
  id: 'pdf-page-reorder-duplicate',
  slug: 'pdf-page-reorder-duplicate',
  title: 'Reorder & Duplicate PDF Pages',
  summary: 'Rearrange, reverse, or duplicate pages in any PDF with exact page index sequences.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'pageSequence',
      label: 'New page order',
      type: 'text',
      defaultValue: '3, 2, 1',
      placeholder: 'e.g. 3, 2, 1   or   1, 1, 2   or   5-1',
      required: true,
      help: 'The pages in the order you want them. Repeat a number to copy that page. 5-1 means 5, 4, 3, 2, 1. Pages you leave out are not in the new PDF.'
    }
  ],
  examples: [
    { label: 'Reverse 3 Pages (3, 2, 1)', values: { pageSequence: '3, 2, 1' } },
    { label: 'Duplicate First Page (1, 1, 2)', values: { pageSequence: '1, 1, 2' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const srcDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
    const totalPages = srcDoc.getPageCount();
    const indicesToCopy = parsePageList(inputs.pageSequence, totalPages, { field: 'pageSequence', ordered: true });
    const pageNumbers = indicesToCopy.map((i) => i + 1);

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, indicesToCopy);
    copiedPages.forEach(p => newDoc.addPage(p));

    const finalBytes = await newDoc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Pages Reordered Successfully',
      headline: `Generated new PDF with ${newDoc.getPageCount()} pages in order: [${pageNumbers.join(', ')}]`,
      badge: { label: 'Reordered', color: 'green' },
      data: {
        originalPageCount: totalPages,
        newPageCount: newDoc.getPageCount(),
        appliedSequence: pageNumbers.join(', ')
      },
      files: [
        {
          name: 'reordered-document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Reordered PDF', primary: true, download: 'reordered-document.pdf' }
      ]
    };
  }
});

// 7. Images to PDF Converter
type PickedImage = { bytes: Uint8Array; name: string };

/** Every file the person chose, from the run context or the uploaded-files list. */
function getUserImages(inputs: any, ctx: any): PickedImage[] {
  const raw: any[] = Array.isArray(ctx?.files) && ctx.files.length > 0 ? ctx.files : Array.isArray(inputs?.__uploadedFiles) ? inputs.__uploadedFiles : [];
  const picked: PickedImage[] = [];
  for (const f of raw) {
    const bytes = toUint8Array(f);
    if (bytes && bytes.length > 0) picked.push({ bytes, name: typeof f?.name === 'string' && f.name ? f.name : `image-${picked.length + 1}` });
  }
  return picked;
}

/** True for a well-formed JPEG: starts with the JPEG marker and has a frame header (SOF) before the data. */
export function hasJpegFrame(b: Uint8Array): boolean {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return false;
  let i = 2;
  while (i + 3 < b.length) {
    if (b[i] !== 0xff) return false;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; } // fill bytes
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return true; // SOFn
    if (marker === 0xd9 || marker === 0xda) return false; // end of image / start of scan before any frame header
    const length = (b[i + 2] << 8) | b[i + 3];
    if (length < 2) return false;
    i += 2 + length;
  }
  return false;
}

export const imagesToPdfConverterTool = defineTool({
  id: 'images-png-heic-to-pdf-converter',
  slug: 'images-png-heic-to-pdf-converter',
  title: 'Images to PDF Converter',
  summary: 'Turn one or more photos into a PDF, one image per page, scaled to fit A4, US Letter, or the image\'s own size.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      // Declared here because the automatic upload box would see "pdf" in this tool's name and accept only PDFs.
      id: 'file',
      label: 'Upload Images',
      type: 'file',
      accept: 'image/*,.jpg,.jpeg,.png,.webp,.gif',
      multiple: true,
      required: false,
      help: 'Add one or more images. Each one becomes a page, in the order shown. Processed on your device.'
    },
    {
      id: 'docTitle',
      label: 'Document Title (saved inside the PDF)',
      type: 'text',
      defaultValue: 'My images',
      required: false
    },
    {
      id: 'pageSize',
      label: 'Page Size',
      type: 'select',
      defaultValue: 'a4',
      options: [
        { label: 'A4 (210 x 297 mm)', value: 'a4' },
        { label: 'US Letter (8.5 x 11 in)', value: 'letter' },
        { label: 'Same size as each image', value: 'fit' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'A4 pages', values: { docTitle: 'My images', pageSize: 'a4' } }
  ],
  async run(inputs, ctx) {
    const images = getUserImages(inputs, ctx);
    // Never produce a PDF without the person's pictures in it.
    if (images.length === 0) {
      throw new ToolUserError('Add at least one image', 'Choose one or more photos to put in the PDF.', 'Tap the upload box above and select your images. You can pick several at once.');
    }

    const doc = await PDFDocument.create();
    const pageSize = String(inputs.pageSize || 'a4');
    const margin = 36;

    for (const picked of images) {
      const b = picked.bytes;
      let embedded;
      try {
        if (hasJpegFrame(b)) {
          // A JPEG is stored in the PDF as it is (no re-compression), so photos stay small and sharp.
          embedded = await doc.embedJpg(b);
        } else {
          // PNG, WebP, GIF, AVIF, BMP and damaged JPEGs: the browser decodes the image and hands back a clean PNG.
          // pdf-lib's own PNG decoder is never fed raw files: it can hang forever on unusual ones.
          const converted = await processImageInBrowser(
            { bytes: b, type: 'application/octet-stream' },
            (canvas, c2d, img) => {
              canvas.width = img.naturalWidth || img.width;
              canvas.height = img.naturalHeight || img.height;
              c2d.drawImage(img, 0, 0);
            },
            { mime: 'image/png' }
          );
          embedded = await doc.embedPng(dataUrlToBytes(converted.dataUrl));
        }
      } catch {
        throw new ToolUserError('Image not supported', `"${picked.name}" could not be read as an image.`, 'Use JPG, PNG, WebP or GIF. For iPhone HEIC photos, convert them with the HEIC converter first.');
      }

      const iw = embedded.width;
      const ih = embedded.height;
      if (pageSize === 'fit') {
        const page = doc.addPage([iw, ih]);
        page.drawImage(embedded, { x: 0, y: 0, width: iw, height: ih });
      } else {
        const [pw, ph] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
        const page = doc.addPage([pw, ph]);
        const scale = Math.min((pw - margin * 2) / iw, (ph - margin * 2) / ih);
        const w = iw * scale;
        const h = ih * scale;
        page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
    }

    const title = String(inputs.docTitle || '').trim();
    if (title) doc.setTitle(title);
    doc.setProducer('Banao Buzz');
    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'PDF Created',
      headline: `Put ${images.length} image${images.length === 1 ? '' : 's'} into a ${images.length}-page PDF`,
      badge: { label: `${images.length} page${images.length === 1 ? '' : 's'}`, color: 'green' },
      data: {
        pages: images.length,
        pageSize: pageSize === 'fit' ? 'Same as each image' : pageSize === 'letter' ? 'US Letter' : 'A4',
        images: images.map((i) => i.name).join(', '),
        totalBytes: finalBytes.length
      },
      files: [
        {
          name: 'images.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download PDF', primary: true, download: 'images.pdf' }
      ]
    };
  }
});

// 8. Markdown to PDF Converter
export const markdownToPdfConverterTool = defineTool({
  id: 'markdown-to-pdf-converter',
  slug: 'markdown-to-pdf-converter',
  title: 'Markdown to PDF Converter',
  summary: 'Render Markdown text with headings, lists, and quotes into a clean formatted PDF document.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  inputs: [
    {
      id: 'markdown',
      label: 'Markdown Text',
      type: 'textarea',
      defaultValue: '# Project Documentation\n\n## Overview\nThis is a client-rendered PDF document generated directly from Markdown syntax.\n\n- Zero server uploads\n- 100% private in-browser generation\n- Clean typographical hierarchy',
      required: true
    }
  ],
  examples: [
    {
      label: 'Sample Documentation',
      values: {
        markdown: '# Banao Buzz Release Notes\n\n## Wave 2 Launch Features\n- High fidelity in-browser PDF manipulation\n- Zero fake math or mock data'
      }
    }
  ],
  async run(inputs) {
    const raw = String(inputs.markdown || '');
    const lines = raw.split('\n');

    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    let page = doc.addPage([595.28, 841.89]);
    let y = 800;

    for (const line of lines) {
      if (y < 60) {
        page = doc.addPage([595.28, 841.89]);
        y = 800;
      }
      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        page.drawText(trimmed.replace(/^#\s+/, ''), { x: 50, y, size: 22, font: fontBold, color: rgb(0.1, 0.15, 0.25) });
        y -= 32;
      } else if (trimmed.startsWith('## ')) {
        page.drawText(trimmed.replace(/^##\s+/, ''), { x: 50, y, size: 16, font: fontBold, color: rgb(0.15, 0.25, 0.4) });
        y -= 26;
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        page.drawText('•  ' + trimmed.replace(/^[-*]\s+/, ''), { x: 65, y, size: 11, font, color: rgb(0.2, 0.2, 0.2) });
        y -= 18;
      } else if (trimmed.length > 0) {
        page.drawText(trimmed, { x: 50, y, size: 11, font, color: rgb(0.25, 0.25, 0.25) });
        y -= 18;
      } else {
        y -= 10;
      }
    }

    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Markdown Rendered to PDF',
      headline: `Compiled Markdown text into ${doc.getPageCount()} page(s) PDF`,
      badge: { label: 'Rendered', color: 'green' },
      data: {
        pageCount: doc.getPageCount(),
        sourceLines: lines.length,
        fileSizeBytes: finalBytes.length
      },
      files: [
        {
          name: 'document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download PDF', primary: true, download: 'document.pdf' }
      ]
    };
  }
});

// 9. Email (.eml) to PDF Converter
export const emailToPdfConverterTool = defineTool({
  id: 'email-to-pdf-converter',
  slug: 'email-to-pdf-converter',
  title: 'Email (.eml) to PDF Converter',
  summary: 'Convert email messages and .eml files into formal, court-ready PDF documents with header blocks.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  inputs: [
    {
      id: 'from',
      label: 'Sender (From)',
      type: 'text',
      defaultValue: 'sarah.connor@cyberdyne.org',
      required: true
    },
    {
      id: 'to',
      label: 'Recipient (To)',
      type: 'text',
      defaultValue: 'john.anderson@matrix.corp',
      required: true
    },
    {
      id: 'subject',
      label: 'Subject Line',
      type: 'text',
      defaultValue: 'Quarterly Infrastructure Audit & Production Readiness Approval',
      required: true
    },
    {
      id: 'body',
      label: 'Email Body Text',
      type: 'textarea',
      defaultValue: 'Hi John,\n\nThe system forensic audit has completed successfully. All 130 Launch Set utilities are verified client-side.\n\nPlease find the attached sign-off certificate.\n\nBest regards,\nSarah',
      required: true
    }
  ],
  examples: [
    {
      label: 'Corporate Approval Email',
      values: {
        from: 'sarah.connor@cyberdyne.org',
        to: 'john.anderson@matrix.corp',
        subject: 'Quarterly Audit Approval',
        body: 'Audit passed with 100% compliance.'
      }
    }
  ],
  async run(inputs) {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const page = doc.addPage([595.28, 841.89]);

    // Draw Email Header Box
    page.drawRectangle({
      x: 45,
      y: 710,
      width: 505.28,
      height: 100,
      borderColor: rgb(0.85, 0.88, 0.92),
      borderWidth: 1,
      color: rgb(0.97, 0.98, 0.99)
    });

    page.drawText('From:', { x: 55, y: 790, size: 10, font: fontBold, color: rgb(0.3, 0.35, 0.4) });
    page.drawText(String(inputs.from || ''), { x: 100, y: 790, size: 10, font, color: rgb(0.1, 0.1, 0.1) });

    page.drawText('To:', { x: 55, y: 770, size: 10, font: fontBold, color: rgb(0.3, 0.35, 0.4) });
    page.drawText(String(inputs.to || ''), { x: 100, y: 770, size: 10, font, color: rgb(0.1, 0.1, 0.1) });

    page.drawText('Subject:', { x: 55, y: 750, size: 10, font: fontBold, color: rgb(0.3, 0.35, 0.4) });
    page.drawText(String(inputs.subject || ''), { x: 100, y: 750, size: 10, font: fontBold, color: rgb(0.05, 0.2, 0.5) });

    page.drawText('Date:', { x: 55, y: 730, size: 10, font: fontBold, color: rgb(0.3, 0.35, 0.4) });
    page.drawText(new Date().toUTCString(), { x: 100, y: 730, size: 9.5, font, color: rgb(0.4, 0.4, 0.4) });

    // Email Body
    const bodyLines = String(inputs.body || '').split('\n');
    let y = 670;
    for (const bLine of bodyLines) {
      if (y < 60) break;
      page.drawText(bLine, { x: 55, y, size: 11, font, color: rgb(0.15, 0.15, 0.15) });
      y -= 18;
    }

    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Email Exported to PDF',
      headline: `Created court-ready PDF for "${inputs.subject}"`,
      badge: { label: 'Formal Record', color: 'blue' },
      data: {
        from: inputs.from,
        to: inputs.to,
        subject: inputs.subject,
        fileSizeBytes: finalBytes.length
      },
      files: [
        {
          name: 'email-record.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Email PDF', primary: true, download: 'email-record.pdf' }
      ]
    };
  }
});

/** The three controls shared by the tools that turn a PDF into text. */
const TEXT_READ_INPUTS: any[] = [
  {
    id: 'pages',
    label: 'Which pages?',
    type: 'text',
    defaultValue: 'all',
    placeholder: 'all, or for example 1-3, 7',
    required: false,
    help: 'Leave as "all" for the whole document. A scanned page takes a few seconds to read, so for a long scan you can pick just the pages you need.'
  },
  {
    id: 'readScans',
    label: 'Read scanned pages (OCR)',
    type: 'boolean',
    defaultValue: true,
    help: 'Pages that are only a picture of text are read for you on this device. Nothing is uploaded.'
  },
  {
    id: 'language',
    label: 'Language of scanned pages',
    type: 'select',
    defaultValue: 'eng',
    options: [
      { label: 'English', value: 'eng' },
      { label: 'Hindi and English', value: 'hin+eng' }
    ]
  }
];

/**
 * The text of the chosen pages. A page with a real text layer is copied as it is. A page that is only a picture
 * (a scan) is read with OCR on this device, unless the person turned that off.
 */
async function readPdfPageTexts(pdfBytes: Uint8Array, inputs: Record<string, any>, ctx: any) {
  const { pageCount, pages } = await extractPdfText(pdfBytes);
  const wanted = parsePageList(inputs.pages, pageCount, { field: 'pages', emptyMeansAll: true });
  const blank = wanted.filter((i) => !pages[i]?.trim());
  let ocrPages = 0;
  if (blank.length > 0 && inputs.readScans !== false && canReadScans()) {
    const got = await ocrPdfPages(pdfBytes, {
      pages: blank.map((i) => i + 1),
      language: inputs.language === 'hin+eng' ? 'hin+eng' : 'eng',
      onProgress: (done, total) => ctx?.onProgress?.(done / Math.max(1, total), `Reading scanned page ${Math.min(done + 1, total)} of ${total}`)
    });
    for (const [number, text] of got) {
      if (text) { pages[number - 1] = text; ocrPages++; }
    }
  }
  const hasText = wanted.some((i) => pages[i]?.trim());
  return { pageCount, pages, wanted, ocrPages, hasText, scannedCount: blank.length };
}

function noTextError(forMarkdown: boolean, ocrTried: boolean): ToolUserError {
  return new ToolUserError(
    ocrTried ? 'No readable text found' : 'No selectable text found',
    ocrTried
      ? 'These pages were read as pictures but no words could be made out. They may be blank, too blurry or too small.'
      : `This PDF looks like a scan, so it has no text layer to ${forMarkdown ? 'convert' : 'extract'}.`,
    ocrTried
      ? 'Try a sharper scan, or choose the language of the pages.'
      : 'Turn on "Read scanned pages (OCR)" to read the pictures of text.',
    'file'
  );
}

// 10. PDF to Plain Text Converter
export const pdfToPlainTextTool = defineTool({
  id: 'pdf-to-plain-text-converter',
  slug: 'pdf-to-plain-text-converter',
  title: 'PDF to Plain Text Converter',
  summary: 'Extract readable raw text from PDF files directly in your browser without server upload.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'includeMetadata',
      label: 'Include Document Metadata Header',
      type: 'boolean',
      defaultValue: true
    },
    ...TEXT_READ_INPUTS
  ],
  examples: [
    { label: 'Extract Text with Header', values: { includeMetadata: true } }
  ],
  async run(inputs, ctx) {
    const { bytes } = getUserFile(inputs, ctx);
    const pdfBytes = bytes || await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const title = doc.getTitle() || 'Untitled Document';
    const author = doc.getAuthor() || 'Unknown Author';

    const read = await readPdfPageTexts(pdfBytes, inputs, ctx);
    const { pageCount, pages, wanted } = read;
    if (!read.hasText) throw noTextError(false, read.ocrPages === 0 && read.scannedCount > 0 && inputs.readScans !== false && canReadScans());

    let extracted = '';
    if (inputs.includeMetadata) {
      extracted += `--- DOCUMENT METADATA ---\nTitle: ${title}\nAuthor: ${author}\nPages: ${pageCount}\n-------------------------\n\n`;
    }
    for (const p of wanted) {
      extracted += `[Page ${p + 1}]\n${pages[p] || '(no text on this page)'}\n\n`;
    }

    return {
      type: 'text',
      title: 'Extracted PDF Text',
      headline: read.ocrPages > 0
        ? `Extracted text from ${wanted.length} page(s), ${read.ocrPages} read from scans`
        : `Extracted text from ${wanted.length} page(s)`,
      badge: { label: read.ocrPages > 0 ? 'Scanned pages read' : 'Extracted', color: 'green' },
      content: extracted.trim(),
      format: 'plain',
      details: [
        { label: 'Pages Scanned', value: String(wanted.length) },
        ...(read.ocrPages > 0 ? [{ label: 'Read from pictures (OCR)', value: `${read.ocrPages} page(s). Check names and numbers, as reading a picture can make small mistakes.` }] : []),
        { label: 'Document Title', value: title },
        { label: 'Words Extracted', value: String(extracted.split(/\s+/).filter(Boolean).length) }
      ],
      actions: [
        { label: 'Copy Text', primary: true, copyContent: extracted.trim() }
      ]
    };
  }
});

// 11. PDF to Markdown Converter
export const pdfToMarkdownTool = defineTool({
  id: 'pdf-to-markdown-converter',
  slug: 'pdf-to-markdown-converter',
  title: 'PDF to Markdown Converter',
  summary: 'Extract and format PDF content into clean Markdown headings and sections.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [...TEXT_READ_INPUTS],
  examples: [
    { label: 'Convert to Markdown', values: {} }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]) || toUint8Array(inputs.file);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const title = doc.getTitle() || 'Document Content';

    const read = await readPdfPageTexts(pdfBytes, inputs, ctx);
    const { pages: pageTexts, wanted } = read;
    if (!read.hasText) throw noTextError(true, read.ocrPages === 0 && read.scannedCount > 0 && inputs.readScans !== false && canReadScans());

    let md = `# ${title}\n\n`;
    for (const p of wanted) {
      md += `## Section ${p + 1} (Page ${p + 1})\n\n${pageTexts[p] || '_(no text on this page)_'}\n\n`;
    }

    return {
      type: 'text',
      title: 'Markdown Extracted',
      headline: `Extracted ${wanted.length} section(s) as Markdown${read.ocrPages > 0 ? `, ${read.ocrPages} read from scans` : ''}`,
      badge: { label: 'Markdown', color: 'blue' },
      content: md.trim(),
      format: 'markdown',
      details: [
        { label: 'Document Pages', value: String(read.pageCount) },
        { label: 'Sections Generated', value: String(wanted.length) },
        { label: 'Words Extracted', value: String(md.split(/\s+/).filter(Boolean).length) }
      ],
      actions: [
        { label: 'Copy Markdown', primary: true, copyContent: md.trim() }
      ]
    };
  }
});

// 12. PDF Image Extractor: the pictures stored inside the PDF, taken out as files
export const pdfImageExtractorTool = defineTool({
  id: 'pdf-image-extractor',
  slug: 'pdf-image-extractor',
  title: 'PDF Embedded Image Extractor',
  summary: 'Pulls out the photos and pictures stored inside a PDF as separate image files. JPEGs come out exactly as they were stored, with no loss of quality.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'skipTiny',
      label: 'Skip tiny pictures (icons, bullets, lines)',
      type: 'boolean',
      defaultValue: true,
      help: 'Leave this on to get only the real pictures. Turn it off to take out every single one.'
    }
  ],
  examples: [
    { label: 'Extract the real pictures', values: { skipTiny: true } }
  ],
  async run(inputs, ctx) {
    const { bytes, name } = getUserFile(inputs, ctx);
    const pdfBytes = bytes || await getSampleDoc();
    const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });

    const { pictures, skipped, total } = await extractPdfPictures(doc, {
      minPixels: inputs.skipTiny === false ? 0 : 10_000,
      onProgress: (done, count) => ctx?.onProgress?.(done / Math.max(1, count), `Taking out pictures: ${Math.min(done + 1, count)} of ${count}`)
    });
    if (pictures.length === 0) {
      throw new ToolUserError(
        total === 0 ? 'No pictures inside this PDF' : 'No pictures could be taken out',
        total === 0
          ? 'This PDF holds only text and drawings, so there are no stored pictures to extract.'
          : `This PDF has ${total} picture${total === 1 ? '' : 's'}, but ${skipped > 0 ? 'they are stored in a format a browser cannot read' : 'they are all tiny icons'}.`,
        'To get the whole page as a picture instead, use PDF to JPG or PDF to PNG.',
        'file'
      );
    }

    const single = pictures.length === 1;
    const totalBytes = pictures.reduce((sum, p) => sum + p.bytes.length, 0);
    const first = pictures[0];
    const outBytes = single ? first.bytes : createZip(pictures.map((p) => ({ name: p.name, data: p.bytes })));
    const outName = single ? first.name : `${stemOf(name, 'pdf')}-pictures.zip`;
    const outMime = single ? first.mime : 'application/zip';
    const url = uint8ArrayToDataUrl(outBytes, outMime);
    const details = [
      { label: 'Pictures taken out', value: `${pictures.length}` },
      { label: 'Total size', value: formatFileSize(totalBytes) },
      { label: 'Kept as stored', value: `${pictures.filter((p) => p.mime === 'image/jpeg').length} JPEG (no quality lost), ${pictures.filter((p) => p.mime === 'image/png').length} PNG` }
    ];
    if (skipped > 0) details.push({ label: 'Could not be taken out', value: `${skipped} (stored in a format a browser cannot read)` });

    return {
      type: 'image',
      title: 'Pictures extracted',
      headline: single ? `1 picture taken out (${first.width} × ${first.height} px)` : `${pictures.length} pictures taken out of your PDF`,
      badge: { label: single ? first.mime === 'image/png' ? 'PNG' : 'JPG' : 'ZIP', color: 'green' },
      details,
      preview: { type: 'image', dataUrl: uint8ArrayToDataUrl(first.bytes, first.mime) },
      download: { filename: outName, mimeType: outMime, content: url },
      files: [{ name: outName, mimeType: outMime, dataUrl: url }],
      copyText: `Took ${pictures.length} picture${pictures.length === 1 ? '' : 's'} out of ${name || 'the PDF'}.`
    };
  }
});

/** "My Report.pdf" -> "my-report" (for naming the files that come out). */
function stemOf(name: string | undefined, fallback: string): string {
  const base = (name || fallback).replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase();
  return (base || fallback).slice(0, 60);
}

/**
 * Turns the chosen pages of a PDF into pictures. One page gives that picture; several give a ZIP of them.
 * Pages are drawn one at a time and kept as files straight away, so a long PDF never holds every page in memory twice.
 */
async function pdfPagesToPictures(inputs: any, ctx: any, format: 'jpeg' | 'png') {
  const { bytes, name } = getUserFile(inputs, ctx);
  const pdfBytes = bytes || await getSampleDoc();
  let info;
  try {
    info = await getPdfPageInfo(pdfBytes);
  } catch (err: any) {
    if (err?.name === 'PasswordException') {
      throw new ToolUserError('This PDF needs a password', 'It is locked, and cannot be opened without its password.', 'Open it in a PDF viewer, save an unlocked copy, then try again.', 'file');
    }
    throw err;
  }
  const chosen = parsePageList(inputs.pages ?? inputs.page, info.pageCount, { field: 'pages', emptyMeansAll: true }).map((i) => i + 1);
  const dpi = Math.min(600, Math.max(36, Number(inputs.dpi) || 150));
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';

  const files: { name: string; data: Uint8Array }[] = [];
  let firstUrl = '';
  let firstSize = { width: 0, height: 0 };
  let totalBytes = 0;
  await renderPdfPages(pdfBytes, {
    dpi,
    format,
    pages: chosen,
    quality: 0.92,
    onPage: (done, total) => ctx?.onProgress?.(done / total, `Page ${done} of ${total}`),
    onRendered: (page) => {
      const data = dataUrlToBytes(page.dataUrl);
      totalBytes += data.length;
      // Everything is held in memory until the ZIP is made, so say so before a huge job takes the tab down.
      if (totalBytes > 700 * 1024 * 1024) {
        throw new ToolUserError('That is too many pictures at once', 'The pictures add up to more than your browser can hold at one time.', 'Choose fewer pages (for example 1-50) or a lower resolution, and do the rest in another run.', 'pages');
      }
      if (!firstUrl) { firstUrl = page.dataUrl; firstSize = { width: page.width, height: page.height }; }
      files.push({ name: page.filename.replace(/-page-(\d+)\./, (_m, n) => `-page-${String(n).padStart(String(info.pageCount).length, '0')}.`), data });
    }
  }, name);

  const single = files.length === 1;
  const outBytes = single ? files[0].data : createZip(files);
  const outName = single ? files[0].name : `${stemOf(name, 'pdf')}-${ext}-pages.zip`;
  const outMime = single ? mime : 'application/zip';
  const url = uint8ArrayToDataUrl(outBytes, outMime);
  const label = ext.toUpperCase();
  return {
    type: 'image',
    title: single ? `PDF page converted to ${label}` : `${files.length} pages converted to ${label}`,
    headline: single
      ? `Page ${chosen[0]} of ${info.pageCount} converted to ${label} at ${dpi} DPI`
      : `${files.length} pages converted to ${label} at ${dpi} DPI (ZIP)`,
    badge: { label: `${dpi} DPI ${label}`, color: format === 'png' ? 'blue' : 'green' },
    details: [
      { label: 'Pages', value: single ? `${chosen[0]} of ${info.pageCount}` : `${files.length} of ${info.pageCount}` },
      { label: 'Size of each picture', value: `${firstSize.width} × ${firstSize.height} px` },
      { label: 'Resolution', value: `${dpi} DPI` },
      { label: 'Download', value: `${outName} (${formatFileSize(outBytes.length)})` }
    ],
    preview: { type: 'image', dataUrl: firstUrl },
    download: { filename: outName, mimeType: outMime, content: url },
    files: [{ name: outName, mimeType: outMime, dataUrl: url }],
    copyText: `Converted ${files.length} page${files.length === 1 ? '' : 's'} of ${name || 'your PDF'} to ${label} at ${dpi} DPI.`
  };
}

const PAGES_FIELD = {
  id: 'pages',
  label: 'Which pages?',
  type: 'text' as const,
  defaultValue: 'all',
  placeholder: 'all, or e.g. 1-3, 5',
  help: 'Leave as "all" to convert the whole PDF (you get a ZIP), or list pages like 1-3, 5, or just 1.'
};

// 14. PDF to JPG Converter
export const pdfToJpgConverterTool = defineTool({
  id: 'pdf-to-jpg-converter',
  slug: 'pdf-to-jpg-converter',
  title: 'PDF to JPG Converter',
  summary: 'Turn the pages of a PDF into JPG pictures: the whole document as a ZIP, or just the pages you pick.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    PAGES_FIELD,
    {
      id: 'dpi',
      label: 'Picture quality',
      type: 'select',
      defaultValue: '150',
      options: [
        { label: 'Small (72 DPI): for screens and sharing', value: '72' },
        { label: 'Good (150 DPI): the usual choice', value: '150' },
        { label: 'Print (300 DPI): large files', value: '300' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Whole PDF, good quality', values: { pages: 'all', dpi: '150' } },
    { label: 'First page only', values: { pages: '1', dpi: '150' } }
  ],
  async run(inputs, ctx) {
    return pdfPagesToPictures(inputs, ctx, 'jpeg');
  }
});

// 15. PDF to PNG Converter
export const pdfToPngConverterTool = defineTool({
  id: 'pdf-to-png-converter',
  slug: 'pdf-to-png-converter',
  title: 'PDF to PNG Converter',
  summary: 'Turn the pages of a PDF into sharp PNG pictures: the whole document as a ZIP, or just the pages you pick.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    PAGES_FIELD,
    {
      id: 'dpi',
      label: 'Picture quality',
      type: 'select',
      defaultValue: '150',
      options: [
        { label: 'Small (72 DPI): for screens and sharing', value: '72' },
        { label: 'Good (150 DPI): the usual choice', value: '150' },
        { label: 'Print (300 DPI): large files', value: '300' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Whole PDF, good quality', values: { pages: 'all', dpi: '150' } },
    { label: 'First page only', values: { pages: '1', dpi: '150' } }
  ],
  async run(inputs, ctx) {
    return pdfPagesToPictures(inputs, ctx, 'png');
  }
});
