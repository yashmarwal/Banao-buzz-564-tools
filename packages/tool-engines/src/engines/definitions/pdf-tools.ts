/**
 * Real In-Browser PDF Operations with pdf-lib (Section 2.5, 3.1 & Phase 2)
 * All operations run 100% in local memory using user files. Zero server transmission.
 */

import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { createSamplePDF } from '../../pdf';

function uint8ArrayToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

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
  summary: 'Extract specific pages or page ranges (e.g. 1-3, 5) from any PDF file in browser memory.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'pages',
      label: 'Page Ranges to Extract',
      type: 'text',
      defaultValue: '1-2',
      placeholder: 'e.g. 1-3, 5',
      required: true,
      help: 'Comma-separated page numbers or ranges (1-indexed)'
    }
  ],
  examples: [
    { label: 'Extract Pages 1-2', values: { pages: '1-2' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes: Uint8Array;
    const uploaded = toUint8Array(ctx?.files?.[0]);
    if (uploaded) {
      pdfBytes = uploaded;
    } else {
      pdfBytes = await getSample3PageDoc();
    }

    const srcDoc = await PDFDocument.load(pdfBytes);
    const totalPages = srcDoc.getPageCount();

    // Parse page ranges (e.g. "1-2, 4")
    const rangeStr = String(inputs.pages || '1');
    const pageIndices: number[] = [];
    const parts = rangeStr.split(',').map(s => s.trim()).filter(Boolean);

    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-').map(s => s.trim());
        const start = Math.max(1, parseInt(startStr, 10));
        const end = Math.min(totalPages, parseInt(endStr, 10));
        for (let i = start; i <= end; i++) {
          pageIndices.push(i - 1);
        }
      } else {
        const p = parseInt(part, 10);
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
          pageIndices.push(p - 1);
        }
      }
    }

    const uniqueIndices = Array.from(new Set(pageIndices)).sort((a, b) => a - b);
    if (uniqueIndices.length === 0) {
      throw new ToolUserError('Invalid Page Range', `Selected pages are outside document range (1 to ${totalPages}).`, 'Enter valid page numbers.', 'pages');
    }

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, uniqueIndices);
    copiedPages.forEach(p => newDoc.addPage(p));

    const resultBytes = await newDoc.save();
    const dataUrl = uint8ArrayToDataUrl(resultBytes, 'application/pdf');

    return {
      extractedPagesCount: uniqueIndices.length,
      originalTotalPages: totalPages,
      byteSize: resultBytes.byteLength,
      dataUrl,
      resultBytes
    };
  },
  present(output) {
    const sizeKb = (output.byteSize / 1024).toFixed(1);
    return {
      headline: `Extracted ${output.extractedPagesCount} Pages Ready (${sizeKb} KB)`,
      subheadline: `Extracted from original ${output.originalTotalPages}-page document.`,
      badge: 'Extracted PDF',
      dataUrl: output.dataUrl,
      download: {
        filename: 'split-pages.pdf',
        mimeType: 'application/pdf',
        content: output.resultBytes
      },
      details: [
        { label: 'Pages Extracted', value: `${output.extractedPagesCount} pages` },
        { label: 'Original Page Count', value: `${output.originalTotalPages} pages` },
        { label: 'Output File Size', value: `${sizeKb} KB` }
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
    }
  ],
  examples: [
    { label: 'Rotate 90° Clockwise', values: { rotation: '90' } }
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
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();

    for (const page of pages) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    }

    const rotatedBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(rotatedBytes, 'application/pdf');

    return {
      pagesCount: pages.length,
      angle,
      byteSize: rotatedBytes.byteLength,
      dataUrl,
      rotatedBytes
    };
  },
  present(output) {
    return {
      headline: `Rotated ${output.pagesCount} Page(s) by ${output.angle}°`,
      subheadline: 'All pages rotated successfully in local browser memory.',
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
      label: 'Page Numbers to Delete (1-indexed)',
      type: 'text',
      defaultValue: '2',
      placeholder: 'e.g. 2, 4',
      required: true,
      help: 'Comma-separated list of page numbers to permanently remove'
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

    const doc = await PDFDocument.load(pdfBytes);
    const totalPages = doc.getPageCount();

    let delList = String(inputs.pagesToDelete || (inputs as any).input || '2')
      .split(',')
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n) && n >= 1 && n <= totalPages)
      .map(n => n - 1)
      .sort((a, b) => b - a); // Delete highest index first to avoid index shifting

    if (delList.length === 0 && totalPages > 1) {
      delList = [1];
    }
    if (delList.length >= totalPages) {
      throw new ToolUserError('Cannot Delete All Pages', 'A PDF document must retain at least one page.', 'Select fewer pages to delete.', 'pagesToDelete');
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

// 4. PDF Text Watermark Stamper
export const pdfAddWatermarkTool = defineTool({
  id: 'pdf-add-text-watermark',
  slug: 'pdf-add-text-watermark',
  title: 'PDF Text Watermark Stamper',
  summary: 'Stamp custom semi-transparent text watermarks (e.g. CONFIDENTIAL, DRAFT) across every page of your PDF.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'watermarkText',
      label: 'Watermark Text',
      type: 'text',
      defaultValue: 'CONFIDENTIAL',
      required: true,
      placeholder: 'e.g. CONFIDENTIAL, DRAFT, COPY'
    },
    {
      id: 'opacity',
      label: 'Watermark Opacity (0.1 to 1.0)',
      type: 'number',
      defaultValue: 0.25,
      min: 0.05,
      max: 1.0,
      step: 0.05,
      inputMode: 'decimal'
    }
  ],
  examples: [
    { label: 'CONFIDENTIAL Watermark', values: { watermarkText: 'CONFIDENTIAL', opacity: 0.25 } },
    { label: 'DRAFT Watermark', values: { watermarkText: 'DRAFT', opacity: 0.2 } }
  ],
  async run(inputs, ctx) {
    let pdfBytes: Uint8Array;
    const uploaded = toUint8Array(ctx?.files?.[0]);
    if (uploaded) {
      pdfBytes = uploaded;
    } else {
      pdfBytes = await createSamplePDF('Confidential Proposal', 'This sensitive document requires a persistent security watermark.');
    }

    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const text = String(inputs.watermarkText || 'CONFIDENTIAL').trim();
    const opacity = Math.max(0.05, Math.min(1.0, Number(inputs.opacity) || 0.25));

    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = Math.min(width, height) / 8;
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const textHeight = font.heightAtSize(fontSize);

      page.drawText(text, {
        x: (width - textWidth) / 2,
        y: (height - textHeight) / 2,
        size: fontSize,
        font,
        color: rgb(0.8, 0.1, 0.1),
        opacity,
        rotate: degrees(45)
      });
    }

    const watermarkedBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(watermarkedBytes, 'application/pdf');

    return {
      watermarkText: text,
      pageCount: pages.length,
      opacity,
      byteSize: watermarkedBytes.byteLength,
      dataUrl,
      watermarkedBytes
    };
  },
  present(output) {
    return {
      headline: `Watermark "${output.watermarkText}" Applied`,
      subheadline: `Stamped diagonally across all ${output.pageCount} pages with ${Math.round(output.opacity * 100)}% opacity.`,
      badge: 'Watermarked PDF',
      dataUrl: output.dataUrl,
      download: {
        filename: 'watermarked.pdf',
        mimeType: 'application/pdf',
        content: output.watermarkedBytes
      },
      details: [
        { label: 'Watermark Text', value: output.watermarkText },
        { label: 'Pages Stamped', value: `${output.pageCount}` },
        { label: 'Opacity', value: `${Math.round(output.opacity * 100)}%` }
      ],
      copyText: `Applied "${output.watermarkText}" watermark across ${output.pageCount} pages.`
    };
  }
});

export const ALL_PDF_TOOLS: ToolDefinition[] = [
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool
];
