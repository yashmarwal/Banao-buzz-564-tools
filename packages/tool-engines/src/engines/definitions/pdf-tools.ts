/**
 * Real In-Browser PDF Operations with pdf-lib (Section 2.5, 3.1 & Phase 2)
 * All operations run 100% in local memory using user files. Zero server transmission.
 */

import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { createSamplePDF } from '../../pdf';
import { parsePageList } from '../../core/page-list';
import { createZip } from '../../core/zip';
import { formatFileSize } from '../../core/file-layer';

import { bytesToDataUrl as uint8ArrayToDataUrl } from '../../core/base64';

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

let cachedSample3Page: Uint8Array | null = null;
async function getSample3PageDoc(): Promise<Uint8Array> {
  if (cachedSample3Page) return cachedSample3Page.slice();
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (let p = 1; p <= 3; p++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(`Sample Document - Page ${p} of 3`, { x: 50, y: 750, size: 24, font, color: rgb(0.1, 0.2, 0.4) });
  }
  cachedSample3Page = await doc.save();
  return cachedSample3Page.slice();
}

// 1. PDF Splitter (Extract Page Ranges)
export const pdfSplitterTool = defineTool({
  id: 'pdf-splitter',
  slug: 'pdf-splitter',
  title: 'PDF Page Splitter & Extractor',
  summary: 'Pull pages out of a PDF: keep the ones you want in one new PDF, or split it into a separate PDF for every page.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'pages',
      label: 'Which pages?',
      type: 'text',
      defaultValue: '1-2',
      placeholder: 'e.g. 1-3, 5   or   2-last   or   odd',
      required: true,
      help: 'Page numbers and ranges, separated by commas. "last" means the last page, "5-" means page 5 to the end, "odd" and "even" also work.'
    },
    {
      id: 'output',
      label: 'Result',
      type: 'select',
      defaultValue: 'one',
      options: [
        { label: 'One PDF with these pages', value: 'one' },
        { label: 'A separate PDF for each of these pages (ZIP)', value: 'each' }
      ]
    }
  ],
  examples: [
    { label: 'Extract Pages 1-2', values: { pages: '1-2', output: 'one' } },
    { label: 'Every page as its own PDF', values: { pages: 'all', output: 'each' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes: Uint8Array;
    const uploaded = toUint8Array(ctx?.files?.[0]);
    if (uploaded) {
      pdfBytes = uploaded;
    } else {
      pdfBytes = await getSample3PageDoc();
    }

    const srcDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
    const totalPages = srcDoc.getPageCount();
    const uniqueIndices = parsePageList(inputs.pages, totalPages, { field: 'pages' });
    const each = inputs.output === 'each';

    let resultBytes: Uint8Array;
    if (each) {
      const width = String(totalPages).length;
      const files: { name: string; data: Uint8Array }[] = [];
      for (let n = 0; n < uniqueIndices.length; n++) {
        const idx = uniqueIndices[n];
        ctx?.onProgress?.(n / uniqueIndices.length, `Saving page ${idx + 1} (${n + 1} of ${uniqueIndices.length})`);
        const single = await PDFDocument.create();
        const [copied] = await single.copyPages(srcDoc, [idx]);
        single.addPage(copied);
        files.push({ name: `page-${String(idx + 1).padStart(width, '0')}.pdf`, data: await single.save() });
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      resultBytes = createZip(files);
    } else {
      const newDoc = await PDFDocument.create();
      const copiedPages = await newDoc.copyPages(srcDoc, uniqueIndices);
      copiedPages.forEach(p => newDoc.addPage(p));
      resultBytes = await newDoc.save();
    }
    const dataUrl = uint8ArrayToDataUrl(resultBytes, each ? 'application/zip' : 'application/pdf');

    return {
      extractedPagesCount: uniqueIndices.length,
      originalTotalPages: totalPages,
      byteSize: resultBytes.byteLength,
      each,
      dataUrl,
      resultBytes
    };
  },
  present(output) {
    const size = formatFileSize(output.byteSize);
    return {
      headline: output.each
        ? `${output.extractedPagesCount} separate PDF${output.extractedPagesCount === 1 ? '' : 's'} ready (${size})`
        : `Extracted ${output.extractedPagesCount} Pages Ready (${size})`,
      subheadline: `Taken from your ${output.originalTotalPages}-page document.`,
      badge: output.each ? 'ZIP of PDFs' : 'Extracted PDF',
      dataUrl: output.each ? undefined : output.dataUrl,
      download: {
        filename: output.each ? 'split-pages.zip' : 'split-pages.pdf',
        mimeType: output.each ? 'application/zip' : 'application/pdf',
        content: output.resultBytes
      },
      details: [
        { label: 'Pages Extracted', value: `${output.extractedPagesCount} pages` },
        { label: 'Original Page Count', value: `${output.originalTotalPages} pages` },
        { label: 'Output File Size', value: size }
      ],
      copyText: `Extracted ${output.extractedPagesCount} pages from PDF.`
    };
  }
});

// 2. PDF Page Rotator
export const pdfRotatePagesTool = defineTool({
  id: 'pdf-rotate-pages',
  slug: 'pdf-rotate-pages',
  title: 'PDF Page Rotator',
  summary: 'Rotate all or specific pages in a PDF document by 90, 180, or 270 degrees.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'rotation',
      label: 'Rotation Angle',
      type: 'select',
      defaultValue: '90',
      options: [
        { label: '90° Clockwise', value: '90' },
        { label: '180° Half Turn', value: '180' },
        { label: '270° Counter-Clockwise (90° CCW)', value: '270' }
      ]
    },
    {
      id: 'pages',
      label: 'Which pages?',
      type: 'text',
      defaultValue: 'all',
      placeholder: 'all, or e.g. 2, 4-6',
      help: 'Leave as "all" to turn every page, or list just the pages that are sideways (for example 2, 4-6, or "even").'
    }
  ],
  examples: [
    { label: 'Rotate 90° Clockwise', values: { rotation: '90', pages: '1' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes: Uint8Array;
    const uploaded = toUint8Array(ctx?.files?.[0]);
    if (uploaded) {
      pdfBytes = uploaded;
    } else {
      pdfBytes = await createSamplePDF('Document Page Orientation', 'This document has been rotated safely in browser RAM.');
    }

    const rawAngle = parseInt(String(inputs.rotation || (inputs as any).input || '90'), 10);
    const angle = (rawAngle === 180 || rawAngle === 270) ? rawAngle : 90;
    const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
    const pages = doc.getPages();
    const chosen = parsePageList(inputs.pages, pages.length, { field: 'pages', emptyMeansAll: true });

    for (const i of chosen) {
      const current = pages[i].getRotation().angle;
      pages[i].setRotation(degrees((current + angle) % 360));
    }

    const rotatedBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(rotatedBytes, 'application/pdf');

    return {
      pagesCount: chosen.length,
      angle,
      byteSize: rotatedBytes.byteLength,
      dataUrl,
      rotatedBytes
    };
  },
  present(output) {
    return {
      headline: `Rotated ${output.pagesCount} Page(s) by ${output.angle}°`,
      subheadline: 'Rotated on your device; nothing was uploaded.',
      badge: `${output.angle}° Rotation`,
      dataUrl: output.dataUrl,
      download: {
        filename: 'rotated-document.pdf',
        mimeType: 'application/pdf',
        content: output.rotatedBytes
      },
      details: [
        { label: 'Rotated Pages', value: `${output.pagesCount}` },
        { label: 'Angle Applied', value: `${output.angle} degrees clockwise` }
      ],
      copyText: `Rotated ${output.pagesCount} pages by ${output.angle} degrees.`
    };
  }
});

// 3. PDF Page Deleter / Remover
export const pdfDeletePagesTool = defineTool({
  id: 'pdf-delete-pages',
  slug: 'pdf-delete-pages',
  title: 'PDF Page Deleter & Cleaner',
  summary: 'Remove blank, duplicate, or unwanted pages from any PDF document.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'pagesToDelete',
      label: 'Pages to delete',
      type: 'text',
      defaultValue: '2',
      placeholder: 'e.g. 2, 4-6   or   last',
      required: true,
      help: 'Page numbers and ranges, separated by commas ("last" is the last page). Your original file is not changed: you get a new copy without these pages.'
    }
  ],
  examples: [
    { label: 'Delete Page 2', values: { pagesToDelete: '2' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes: Uint8Array;
    const uploaded = toUint8Array(ctx?.files?.[0]);
    if (uploaded) {
      pdfBytes = uploaded;
    } else {
      pdfBytes = await getSample3PageDoc();
    }

    const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
    const totalPages = doc.getPageCount();

    // Highest first, so removing one page never shifts the ones still to be removed.
    const delList = parsePageList(inputs.pagesToDelete ?? (inputs as any).input, totalPages, { field: 'pagesToDelete' }).sort((a, b) => b - a);
    if (delList.length >= totalPages) {
      throw new ToolUserError('That would delete every page', 'A PDF needs at least one page left.', 'Leave at least one page out of the list.', 'pagesToDelete');
    }

    for (const idx of delList) {
      doc.removePage(idx);
    }

    const savedBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(savedBytes, 'application/pdf');

    return {
      deletedCount: delList.length,
      remainingCount: doc.getPageCount(),
      originalTotal: totalPages,
      byteSize: savedBytes.byteLength,
      dataUrl,
      savedBytes
    };
  },
  present(output) {
    return {
      headline: `Deleted ${output.deletedCount} Pages (${output.remainingCount} Remaining)`,
      subheadline: `Cleaned PDF document reduced from ${output.originalTotal} to ${output.remainingCount} pages.`,
      badge: 'Cleaned PDF',
      dataUrl: output.dataUrl,
      download: {
        filename: 'pages-removed.pdf',
        mimeType: 'application/pdf',
        content: output.savedBytes
      },
      details: [
        { label: 'Pages Deleted', value: `${output.deletedCount}` },
        { label: 'Remaining Pages', value: `${output.remainingCount}` },
        { label: 'Original Page Count', value: `${output.originalTotal}` }
      ],
      copyText: `Deleted ${output.deletedCount} pages from PDF.`
    };
  }
});

export const ALL_PDF_TOOLS: ToolDefinition[] = [
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
];
