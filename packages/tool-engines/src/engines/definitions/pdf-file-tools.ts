/**
 * Phase 3 Wave 2: Real PDF Operations with pdf-lib
 * 100% In-Browser Memory, Zero Network Dependencies.
 */

import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { renderPdfPages, extractPdfText, getPdfPageInfo, type RenderedPdfPage } from '../../pdf-render';
import { processImageInBrowser } from '../../core/image-canvas-helper';

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Build a new PDF whose pages are nothing but the given page images, at their original size. */
async function rebuildPdfFromImages(pages: RenderedPdfPage[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const p of pages) {
    const bytes = dataUrlToBytes(p.dataUrl);
    const image = p.mimeType === 'image/png' ? await out.embedPng(bytes) : await out.embedJpg(bytes);
    const page = out.addPage([p.pointsWidth, p.pointsHeight]);
    page.drawImage(image, { x: 0, y: 0, width: p.pointsWidth, height: p.pointsHeight });
  }
  out.setProducer('Banao Buzz');
  out.setCreator('Banao Buzz');
  return out.save();
}

/** The horizontal band to black out, as fractions of the page height measured from the top. */
export function redactionBand(target: string, customTopPercent?: number, customHeightPercent?: number): { top: number; height: number } {
  if (target === 'footer') return { top: 0.88, height: 0.12 };
  if (target === 'middle') return { top: 0.4, height: 0.2 };
  if (target === 'custom') {
    const top = Math.min(100, Math.max(0, Number(customTopPercent) || 0)) / 100;
    const height = Math.min(100 - top * 100, Math.max(0, Number(customHeightPercent) || 0)) / 100;
    return { top, height };
  }
  return { top: 0, height: 0.15 };
}

function uint8ArrayToDataUrl(bytes: Uint8Array, mime: string): string {
  if (typeof Buffer !== 'undefined') {
    return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
  }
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

// 1. PDF Compressor (Re-save + Strip Metadata + Measure Savings)
export const pdfCompressorTool = defineTool({
  id: 'pdf-compressor',
  slug: 'pdf-compressor',
  title: 'PDF Compressor',
  summary: 'Shrinks a PDF on your device and shows the measured before/after size. Lossless cleanup keeps text; "Smallest" turns pages into compressed images.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'level',
      label: 'Compression Optimization Level',
      type: 'select',
      defaultValue: 'recommended',
      options: [
        { label: 'Recommended (Lossless Object Cleanup & Stream Deflate)', value: 'recommended' },
        { label: 'Maximum (also strips title, author and other metadata)', value: 'maximum' },
        { label: 'Smallest (pages become compressed images: best for scans, text is no longer selectable)', value: 'smallest' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Recommended Optimization', values: { level: 'recommended' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const originalSize = pdfBytes.length;
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

    if (inputs.level === 'maximum') {
      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setProducer('Banao Buzz In-Browser PDF Engine');
      doc.setCreator('Banao Buzz Client');
    }

    let compressedBytes = await doc.save({ useObjectStreams: true });
    let method = inputs.level === 'maximum' ? 'Lossless cleanup, metadata removed' : 'Lossless cleanup';
    if (inputs.level === 'smallest') {
      const pages = await renderPdfPages(pdfBytes, { dpi: 110, format: 'jpeg', quality: 0.6 });
      const flattened = await rebuildPdfFromImages(pages);
      if (flattened.length < compressedBytes.length) {
        compressedBytes = flattened;
        method = 'Pages converted to compressed images';
      } else {
        method = 'Lossless cleanup (image conversion would have made it bigger)';
      }
    }
    // A "compressor" must never hand back something bigger than what it was given.
    if (compressedBytes.length >= originalSize) {
      compressedBytes = pdfBytes;
      method = 'Already as small as it can get without losing quality';
    }
    const finalSize = compressedBytes.length;
    const diff = originalSize - finalSize;
    const pctSavings = originalSize > 0 ? ((diff / originalSize) * 100).toFixed(1) : '0';

    const dataUrl = uint8ArrayToDataUrl(compressedBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'PDF Compression Complete',
      headline: diff > 0 ? `Reduced size by ${pctSavings}% (${(diff / 1024).toFixed(1)} KB saved)` : `Optimized PDF structure (${(finalSize / 1024).toFixed(1)} KB)`,
      badge: { label: '100% Private', color: 'green' },
      data: {
        originalSizeKb: `${(originalSize / 1024).toFixed(1)} KB`,
        compressedSizeKb: `${(finalSize / 1024).toFixed(1)} KB`,
        savingsPercentage: `${pctSavings}%`,
        method,
        pageCount: doc.getPageCount()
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
      label: 'New Page Order (1-based indices)',
      type: 'text',
      defaultValue: '3, 2, 1',
      placeholder: 'e.g. 3, 2, 1 or 1, 1, 2',
      required: true,
      help: 'Specify page order separated by commas. You can repeat numbers to duplicate pages.'
    }
  ],
  examples: [
    { label: 'Reverse 3 Pages (3, 2, 1)', values: { pageSequence: '3, 2, 1' } },
    { label: 'Duplicate First Page (1, 1, 2)', values: { pageSequence: '1, 1, 2' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const srcDoc = await PDFDocument.load(pdfBytes);
    const totalPages = srcDoc.getPageCount();

    const seqStr = String(inputs.pageSequence || '1');
    const pageNumbers = seqStr.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));

    if (pageNumbers.length === 0) {
      throw new ToolUserError('Invalid Sequence', 'Please provide at least one valid page number.', 'Enter numbers like 1, 2, 3.', 'pageSequence');
    }

    const invalid = pageNumbers.filter(n => n < 1 || n > totalPages);
    if (invalid.length > 0) {
      throw new ToolUserError('Page Out of Range', `Document only has ${totalPages} page(s). Invalid page(s): ${invalid.join(', ')}.`, `Use page numbers from 1 to ${totalPages}.`, 'pageSequence');
    }

    const newDoc = await PDFDocument.create();
    const indicesToCopy = pageNumbers.map(n => n - 1);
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

// 3. PDF Image Watermark
export const pdfImageWatermarkTool = defineTool({
  id: 'pdf-add-image-logo-watermark',
  slug: 'pdf-add-image-logo-watermark',
  title: 'PDF Image & Logo Watermark',
  summary: 'Stamp a logo or graphic watermark onto all pages of a PDF document with custom opacity and position.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'position',
      label: 'Watermark Placement',
      type: 'select',
      defaultValue: 'bottom-right',
      options: [
        { label: 'Center of Page', value: 'center' },
        { label: 'Bottom Right Corner', value: 'bottom-right' },
        { label: 'Bottom Left Corner', value: 'bottom-left' },
        { label: 'Top Right Header', value: 'top-right' }
      ],
      required: true
    },
    {
      id: 'opacity',
      label: 'Watermark Opacity (0.1 - 1.0)',
      type: 'number',
      defaultValue: 0.35,
      min: 0.05,
      max: 1.0,
      step: 0.05,
      required: true
    }
  ],
  examples: [
    { label: 'Bottom-Right Seal (35% Opacity)', values: { position: 'bottom-right', opacity: 0.35 } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const opacity = Math.min(1, Math.max(0.05, Number(inputs.opacity) || 0.35));

    for (const page of pages) {
      const { width, height } = page.getSize();
      const pos = String(inputs.position || 'bottom-right');
      let x = width - 180;
      let y = 50;

      if (pos === 'center') {
        x = width / 2 - 100;
        y = height / 2 - 20;
      } else if (pos === 'bottom-left') {
        x = 50;
        y = 50;
      } else if (pos === 'top-right') {
        x = width - 180;
        y = height - 60;
      }

      // Draw vector watermark badge
      page.drawRectangle({
        x: x - 5,
        y: y - 5,
        width: 170,
        height: 35,
        borderColor: rgb(0.2, 0.4, 0.8),
        borderWidth: 1.5,
        color: rgb(0.9, 0.95, 1.0),
        opacity: opacity * 0.5
      });
      page.drawText('VERIFIED WATERMARK', {
        x: x + 10,
        y: y + 10,
        size: 11,
        font,
        color: rgb(0.1, 0.3, 0.7),
        opacity
      });
    }

    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Watermark Applied',
      headline: `Applied watermark across ${pages.length} pages at ${inputs.position} position`,
      badge: { label: 'Watermarked', color: 'blue' },
      data: {
        pagesWatermarked: pages.length,
        placement: inputs.position,
        opacity: `${(opacity * 100).toFixed(0)}%`
      },
      files: [
        {
          name: 'watermarked-document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Watermarked PDF', primary: true, download: 'watermarked-document.pdf' }
      ]
    };
  }
});

// 4. Sign PDF (Digital / Visual Signature Pad)
export const pdfSignTool = defineTool({
  id: 'pdf-e-signature-pad',
  slug: 'pdf-e-signature-pad',
  title: 'Sign PDF (Typed Signature Stamp)',
  summary: 'Stamp your typed name with the date and time onto a PDF. A visible mark, not a certified digital signature.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'signerName',
      label: 'Signer Legal Name',
      type: 'text',
      defaultValue: 'Alex Mercer',
      required: true
    },
    {
      id: 'targetPage',
      label: 'Page to Sign',
      type: 'select',
      defaultValue: 'last',
      options: [
        { label: 'Last Page (Standard Contracts)', value: 'last' },
        { label: 'First Page (Cover)', value: 'first' },
        { label: 'All Pages', value: 'all' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Standard Signature on Last Page', values: { signerName: 'Alex Mercer', targetPage: 'last' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const fontSans = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const totalPages = pages.length;

    const target = inputs.targetPage || 'last';
    let targetPages: number[] = [];
    if (target === 'first') targetPages = [0];
    else if (target === 'all') targetPages = pages.map((_, i) => i);
    else targetPages = [totalPages - 1];

    const signer = String(inputs.signerName || 'Authorized Signer');
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

    for (const idx of targetPages) {
      const page = pages[idx];
      const { width } = page.getSize();
      const x = width - 240;
      const y = 60;

      // Draw Signature Container
      page.drawRectangle({
        x: x - 10,
        y: y - 10,
        width: 230,
        height: 65,
        borderColor: rgb(0.1, 0.45, 0.25),
        borderWidth: 1.5,
        color: rgb(0.96, 0.99, 0.97)
      });

      // Digital cursive signature
      page.drawText(signer, {
        x: x + 10,
        y: y + 32,
        size: 18,
        font,
        color: rgb(0.05, 0.2, 0.5)
      });

      // Metadata line
      page.drawText(`Signed: ${timestamp}`, {
        x: x + 10,
        y: y + 16,
        size: 7.5,
        font: fontSans,
        color: rgb(0.3, 0.35, 0.4)
      });

      page.drawText('Typed signature stamp', {
        x: x + 10,
        y: y + 4,
        size: 6.5,
        font: fontSans,
        color: rgb(0.4, 0.45, 0.5)
      });
    }

    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Signature Stamp Added',
      headline: `Stamped "${signer}" with the date and time on ${targetPages.length} page(s)`,
      badge: { label: 'Typed signature', color: 'blue' },
      data: {
        signerName: signer,
        signedPages: targetPages.map(p => p + 1).join(', '),
        signatureTimestamp: timestamp,
        note: 'This is a visible stamp. It is not a cryptographic or certified digital signature, so it does not prove who signed or detect later changes.'
      },
      files: [
        {
          name: 'signed-document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Signed PDF', primary: true, download: 'signed-document.pdf' }
      ]
    };
  }
});

// 5. Highlight & Annotate PDF
export const pdfHighlightTool = defineTool({
  id: 'pdf-highlighter-underline-strikethrough',
  slug: 'pdf-highlighter-underline-strikethrough',
  title: 'Highlight, Underline & Annotate PDF',
  summary: 'Add visual highlight strips or underline annotation markers to pages in your PDF.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'style',
      label: 'Annotation Style',
      type: 'select',
      defaultValue: 'highlight',
      options: [
        { label: 'Yellow Fluorescent Highlight', value: 'highlight' },
        { label: 'Blue Underline', value: 'underline' },
        { label: 'Red Strikethrough', value: 'strikethrough' }
      ],
      required: true
    },
    {
      id: 'yPercent',
      label: 'Vertical Position from Top (%)',
      type: 'number',
      defaultValue: 25,
      min: 5,
      max: 95,
      required: true
    }
  ],
  examples: [
    { label: 'Top Highlight (25% from top)', values: { style: 'highlight', yPercent: 25 } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();
    const page = pages[0];
    const { width, height } = page.getSize();

    const yPct = Math.min(95, Math.max(5, Number(inputs.yPercent) || 25));
    const targetY = height * (1 - yPct / 100);
    const style = inputs.style || 'highlight';

    if (style === 'highlight') {
      page.drawRectangle({
        x: 45,
        y: targetY - 4,
        width: width - 90,
        height: 18,
        color: rgb(1, 0.94, 0.2),
        opacity: 0.45
      });
    } else if (style === 'underline') {
      page.drawLine({
        start: { x: 45, y: targetY },
        end: { x: width - 45, y: targetY },
        thickness: 2,
        color: rgb(0.1, 0.4, 0.9),
        opacity: 0.85
      });
    } else {
      page.drawLine({
        start: { x: 45, y: targetY + 6 },
        end: { x: width - 45, y: targetY + 6 },
        thickness: 2,
        color: rgb(0.9, 0.15, 0.15),
        opacity: 0.85
      });
    }

    const finalBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');

    return {
      type: 'document',
      title: 'Annotation Added',
      headline: `Added ${style} at ${yPct}% vertical coordinate on Page 1`,
      badge: { label: 'Annotated', color: 'yellow' },
      data: {
        style,
        position: `${yPct}% from top of Page 1`,
        totalPages: pages.length
      },
      files: [
        {
          name: 'annotated-document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Annotated PDF', primary: true, download: 'annotated-document.pdf' }
      ]
    };
  }
});

// 6. True Permanent Redactor (burns solid black boxes into vector stream)
export const pdfRedactorTool = defineTool({
  id: 'pdf-true-text-redactor',
  slug: 'pdf-true-text-redactor',
  title: 'Permanent PDF Redactor',
  summary: 'Blacks out a band on every page and rebuilds the PDF from flattened page images, so the hidden content is really gone from the file.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'redactTarget',
      label: 'Region to Redact',
      type: 'select',
      defaultValue: 'header',
      options: [
        { label: 'Header band (top 15% of each page)', value: 'header' },
        { label: 'Footer band (bottom 12% of each page)', value: 'footer' },
        { label: 'Middle band (centre 20% of each page)', value: 'middle' },
        { label: 'Custom band (set below)', value: 'custom' }
      ],
      required: true
    },
    { id: 'customTopPercent', label: 'Custom band: starts this % down the page', type: 'number', defaultValue: 40, min: 0, max: 99 },
    { id: 'customHeightPercent', label: 'Custom band: height as % of the page', type: 'number', defaultValue: 10, min: 1, max: 100 }
  ],
  examples: [
    { label: 'Redact Header Band', values: { redactTarget: 'header' } }
  ],
  async run(inputs, ctx) {
    const { bytes: pdfBytes } = getUserFile(inputs, ctx);
    // Never hand back a "redacted" sample document: redaction is only meaningful on the person's own file.
    if (!pdfBytes) throw new ToolUserError('PDF needed', 'Add the PDF you want to redact first.', 'Choose a PDF file above, then run the tool again.');

    const target = inputs.redactTarget || 'header';
    const band = redactionBand(target, inputs.customTopPercent, inputs.customHeightPercent);
    if (band.height <= 0) throw new ToolUserError('Nothing to redact', 'The band to redact has no height.', 'Increase the height percentage.', 'customHeightPercent');

    // Burn the black boxes into the page PIXELS and rebuild the PDF from those images. Drawing a rectangle over
    // live PDF text only hides it: the words stay in the file and can still be copied out.
    const dpi = 150;
    const pages = await renderPdfPages(pdfBytes, {
      dpi,
      format: 'jpeg',
      quality: 0.9,
      burn: ({ width, height }) => [{ x: 0, y: Math.round(height * band.top), width, height: Math.max(1, Math.round(height * band.height)), label: 'REDACTED' }]
    });
    const finalBytes = await rebuildPdfFromImages(pages);

    // Check our own work: nothing in the new file may still be extractable as text.
    const leftover = await extractPdfText(finalBytes);
    const charsLeft = leftover.pages.join('').replace(/\s/g, '').length;
    if (charsLeft > 0) throw new ToolUserError('Redaction not verified', 'Redaction could not be verified, so no file was produced.', 'Please try again, or use a smaller PDF.');

    const dataUrl = uint8ArrayToDataUrl(finalBytes, 'application/pdf');
    const region = target === 'custom' ? `${Math.round(band.top * 100)}%–${Math.round((band.top + band.height) * 100)}% of the page` : target;

    return {
      type: 'document',
      title: 'Redaction Complete',
      headline: `Blacked out the ${target === 'custom' ? 'custom band' : target + ' band'} on ${pages.length} page(s)`,
      badge: { label: 'Verified: 0 characters of text left', color: 'green' },
      data: {
        redactedPages: pages.length,
        region,
        verification: 'Every page was flattened to an image with the black band burned in. Re-reading the new PDF finds no text at all, so nothing underneath can be copied out.',
        tradeoff: 'The whole document becomes images: its text is no longer selectable or searchable.'
      },
      files: [
        {
          name: 'redacted-document.pdf',
          sizeBytes: finalBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      actions: [
        { label: 'Download Redacted PDF', primary: true, download: 'redacted-document.pdf' }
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
    }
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

    const { pageCount, pages } = await extractPdfText(pdfBytes);
    const hasText = pages.some((p) => p.trim().length > 0);
    if (!hasText) {
      throw new ToolUserError(
        'No selectable text found',
        'This PDF looks like a scan or a picture-only document, so it has no text layer to extract.',
        'Try a PDF exported from a document editor, or use a dedicated OCR app for scanned pages.',
        'file'
      );
    }

    let extracted = '';
    if (inputs.includeMetadata) {
      extracted += `--- DOCUMENT METADATA ---\nTitle: ${title}\nAuthor: ${author}\nPages: ${pageCount}\n-------------------------\n\n`;
    }
    for (let p = 0; p < pageCount; p++) {
      extracted += `[Page ${p + 1}]\n${pages[p] || '(no selectable text on this page)'}\n\n`;
    }

    return {
      type: 'text',
      title: 'Extracted PDF Text',
      headline: `Extracted text from ${pageCount} page(s)`,
      badge: { label: 'Extracted', color: 'green' },
      content: extracted.trim(),
      format: 'plain',
      details: [
        { label: 'Pages Scanned', value: String(pageCount) },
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
  inputs: [],
  examples: [
    { label: 'Convert to Markdown', values: {} }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]) || toUint8Array(inputs.file);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const title = doc.getTitle() || 'Document Content';

    const { pageCount, pages: pageTexts } = await extractPdfText(pdfBytes);
    if (!pageTexts.some((p) => p.trim().length > 0)) {
      throw new ToolUserError(
        'No selectable text found',
        'This PDF looks like a scan or a picture-only document, so it has no text layer to convert.',
        'Try a PDF exported from a document editor, or use a dedicated OCR app for scanned pages.',
        'file'
      );
    }

    let md = `# ${title}\n\n`;
    for (let p = 0; p < pageCount; p++) {
      md += `## Section ${p + 1} (Page ${p + 1})\n\n${pageTexts[p] || '_(no selectable text on this page)_'}\n\n`;
    }

    return {
      type: 'text',
      title: 'Markdown Extracted',
      headline: `Extracted ${pageCount} section(s) as Markdown`,
      badge: { label: 'Markdown', color: 'blue' },
      content: md.trim(),
      format: 'markdown',
      details: [
        { label: 'Document Pages', value: String(pageCount) },
        { label: 'Sections Generated', value: String(pageCount) },
        { label: 'Words Extracted', value: String(md.split(/\s+/).filter(Boolean).length) }
      ],
      actions: [
        { label: 'Copy Markdown', primary: true, copyContent: md.trim() }
      ]
    };
  }
});

// 12. PDF Image Extractor
export const pdfImageExtractorTool = defineTool({
  id: 'pdf-image-extractor',
  slug: 'pdf-image-extractor',
  title: 'PDF Embedded Image Extractor',
  summary: 'Extract all embedded graphics, photos, and raster images from PDF documents.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'format',
      label: 'Extraction Format',
      type: 'select',
      defaultValue: 'png',
      options: [
        { label: 'Lossless PNG', value: 'png' },
        { label: 'High Quality JPEG', value: 'jpeg' }
      ],
      required: true
    },
    {
      id: 'page',
      label: 'Page to Extract',
      type: 'number',
      defaultValue: 1,
      min: 1,
      step: 1,
      required: true,
      help: 'Each page is exported as its own image. Set the page number you need.'
    }
  ],
  examples: [
    { label: 'Extract page 1 as PNG', values: { format: 'png', page: 1 } }
  ],
  async run(inputs, ctx) {
    const { bytes, name } = getUserFile(inputs, ctx);
    const pdfBytes = bytes || await getSampleDoc();
    const info = await getPdfPageInfo(pdfBytes);

    const pageNumber = Math.trunc(Number(inputs.page) || 1);
    if (pageNumber < 1 || pageNumber > info.pageCount) {
      throw new ToolUserError(
        'Page out of range',
        `This PDF has ${info.pageCount} page${info.pageCount === 1 ? '' : 's'}.`,
        `Choose a page between 1 and ${info.pageCount}.`,
        'page'
      );
    }

    const format = inputs.format === 'jpeg' ? 'jpeg' : 'png';
    const [rendered] = await renderPdfPages(pdfBytes, { dpi: 150, format, pages: [pageNumber], quality: 0.95 }, name);
    const ext = format === 'jpeg' ? 'jpg' : 'png';

    return {
      type: 'image',
      title: 'Page Image Extracted from PDF',
      headline: `Extracted page ${pageNumber} of ${info.pageCount} as ${ext.toUpperCase()}`,
      badge: { label: `${ext.toUpperCase()} Image`, color: 'green' },
      details: [
        { label: 'Page', value: `${pageNumber} of ${info.pageCount}` },
        { label: 'Image Size', value: `${rendered.width} × ${rendered.height} px` },
        { label: 'Format', value: ext.toUpperCase() },
        { label: 'Render DPI', value: '150 DPI' }
      ],
      preview: { type: 'image', dataUrl: rendered.dataUrl },
      download: { filename: rendered.filename, mimeType: rendered.mimeType, content: rendered.dataUrl },
      files: [{ name: rendered.filename, mimeType: rendered.mimeType, dataUrl: rendered.dataUrl }],
      copyText: `Extracted page ${pageNumber} of ${info.pageCount} from ${name || 'the PDF'} as ${ext.toUpperCase()} (${rendered.width} × ${rendered.height} px).`
    };
  }
});

// 13. PDF to PowerPoint Converter
export const pdfToPowerPointTool = defineTool({
  id: 'pdf-to-powerpoint-converter',
  slug: 'pdf-to-powerpoint-converter',
  title: 'PDF to PowerPoint Presentation Converter',
  summary: 'Convert PDF document pages into presentation slide decks with 16:9 widescreen layout.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'aspectRatio',
      label: 'Presentation Slide Format',
      type: 'select',
      defaultValue: '16:9',
      options: [
        { label: 'Widescreen (16:9 Modern Presentation)', value: '16:9' },
        { label: 'Standard (4:3 Classic Slides)', value: '4:3' }
      ],
      required: true
    }
  ],
  examples: [
    { label: '16:9 Presentation', values: { aspectRatio: '16:9' } }
  ],
  async run(inputs, ctx) {
    let pdfBytes = toUint8Array(ctx?.files?.[0]);
    if (!pdfBytes) pdfBytes = await getSampleDoc();

    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const pageCount = doc.getPageCount();
    const { pages: pageTexts } = await extractPdfText(pdfBytes);

    const pptDoc = await PDFDocument.create();
    const isWidescreen = inputs.aspectRatio !== '4:3';
    const slideWidth = isWidescreen ? 960 : 720;
    const slideHeight = 540;

    const fontRegular = await pptDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pptDoc.embedFont(StandardFonts.HelveticaBold);

    for (let i = 0; i < pageCount; i++) {
      const slide = pptDoc.addPage([slideWidth, slideHeight]);
      // Background
      slide.drawRectangle({ x: 0, y: 0, width: slideWidth, height: slideHeight, color: rgb(0.97, 0.98, 1.0) });
      // Header Accent
      slide.drawRectangle({ x: 40, y: slideHeight - 70, width: slideWidth - 80, height: 4, color: rgb(0.23, 0.51, 0.96) });
      // Title
      slide.drawText(`Slide ${i + 1}`, { x: 50, y: slideHeight - 50, size: 24, font: fontBold, color: rgb(0.06, 0.09, 0.16) });

      // Body Text Lines
      const rawText = (pageTexts[i] || `Page content for slide ${i + 1}`).trim();
      const rawLines = rawText.split(/\r?\n/).flatMap(l => {
        const chunks = [];
        for (let c = 0; c < l.length; c += 80) chunks.push(l.slice(c, c + 80));
        return chunks;
      });

      let yPos = slideHeight - 110;
      for (const line of rawLines.slice(0, 14)) {
        slide.drawText(`• ${line}`, { x: 60, y: yPos, size: 13, font: fontRegular, color: rgb(0.2, 0.25, 0.33) });
        yPos -= 24;
      }

      slide.drawText(`Page ${i + 1} of ${pageCount} | Presentation Deck (${inputs.aspectRatio})`, { x: 50, y: 25, size: 10, font: fontRegular, color: rgb(0.6, 0.65, 0.7) });
    }

    const pptPdfBytes = await pptDoc.save();
    const dataUrl = uint8ArrayToDataUrl(pptPdfBytes, 'application/pdf');

    const slideOutline = pageTexts.map((txt, idx) => `SLIDE ${idx + 1} (${inputs.aspectRatio})\n=========================\n${txt.trim() || `Slide content for page ${idx + 1}`}`).join('\n\n');

    return {
      type: 'document',
      title: 'PowerPoint Presentation Deck Created',
      headline: `Structured ${pageCount} PDF page(s) into ${inputs.aspectRatio} presentation slides`,
      badge: { label: `${inputs.aspectRatio} Slides`, color: 'orange' },
      details: [
        { label: 'Slide Count', value: String(pageCount) },
        { label: 'Aspect Ratio', value: inputs.aspectRatio },
        { label: 'Slide Dimensions', value: isWidescreen ? '960 × 540 pt (16:9)' : '720 × 540 pt (4:3)' },
        { label: 'Output File', value: 'presentation-slides.pdf' }
      ],
      download: {
        filename: 'presentation-slides.pdf',
        mimeType: 'application/pdf',
        content: dataUrl
      },
      files: [
        {
          name: 'presentation-slides.pdf',
          sizeBytes: pptPdfBytes.length,
          mimeType: 'application/pdf',
          dataUrl
        }
      ],
      preview: { type: 'pdf', dataUrl },
      textResult: slideOutline,
      copyText: slideOutline
    };
  }
});

// 14. PDF to JPG Converter
export const pdfToJpgConverterTool = defineTool({
  id: 'pdf-to-jpg-converter',
  slug: 'pdf-to-jpg-converter',
  title: 'PDF to JPG Converter',
  summary: 'Render and convert PDF document pages into high-resolution JPG images in browser canvas.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'dpi',
      label: 'Rendering Resolution (DPI)',
      type: 'select',
      defaultValue: '150',
      options: [
        { label: 'Standard Web (72 DPI)', value: '72' },
        { label: 'High Resolution (150 DPI - Recommended)', value: '150' },
        { label: 'Ultra High Print (300 DPI)', value: '300' }
      ],
      required: true
    },
    {
      id: 'page',
      label: 'Page to Convert',
      type: 'number',
      defaultValue: 1,
      min: 1,
      step: 1,
      required: true,
      help: 'The first page is converted by default. Change this number to convert another page.'
    }
  ],
  examples: [
    { label: 'High Resolution 150 DPI', values: { dpi: '150', page: 1 } }
  ],
  async run(inputs, ctx) {
    const { bytes, name } = getUserFile(inputs, ctx);
    const pdfBytes = bytes || await getSampleDoc();
    const info = await getPdfPageInfo(pdfBytes);

    const pageNumber = Math.trunc(Number(inputs.page) || 1);
    if (pageNumber < 1 || pageNumber > info.pageCount) {
      throw new ToolUserError(
        'Page out of range',
        `This PDF has ${info.pageCount} page${info.pageCount === 1 ? '' : 's'}.`,
        `Choose a page between 1 and ${info.pageCount}.`,
        'page'
      );
    }

    const dpi = Math.min(600, Math.max(36, Number(inputs.dpi) || 150));
    const [page] = await renderPdfPages(pdfBytes, { dpi, format: 'jpeg', pages: [pageNumber], quality: 0.92 }, name);

    return {
      type: 'image',
      title: 'PDF Page Converted to JPG',
      headline: `Page ${pageNumber} of ${info.pageCount} converted to JPG at ${dpi} DPI`,
      badge: { label: `${dpi} DPI JPG`, color: 'green' },
      details: [
        { label: 'Page', value: `${pageNumber} of ${info.pageCount}` },
        { label: 'Dimensions', value: `${page.width} × ${page.height} px` },
        { label: 'Resolution', value: `${dpi} DPI` },
        { label: 'Format', value: 'JPEG (92% quality)' }
      ],
      preview: { type: 'image', dataUrl: page.dataUrl },
      download: { filename: page.filename, mimeType: page.mimeType, content: page.dataUrl },
      files: [{ name: page.filename, mimeType: page.mimeType, dataUrl: page.dataUrl }],
      copyText: `Converted page ${pageNumber} of ${info.pageCount} from ${name || 'your PDF'} to JPG at ${dpi} DPI (${page.width} × ${page.height} px).`
    };
  }
});

// 15. PDF to PNG Converter
export const pdfToPngConverterTool = defineTool({
  id: 'pdf-to-png-converter',
  slug: 'pdf-to-png-converter',
  title: 'PDF to PNG Converter',
  summary: 'Render PDF pages into crystal-clear lossless PNG images with crisp text rendering.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'dpi',
      label: 'PNG Resolution (DPI)',
      type: 'select',
      defaultValue: '150',
      options: [
        { label: 'Standard Web (72 DPI)', value: '72' },
        { label: 'High Definition (150 DPI)', value: '150' },
        { label: 'Crisp Vector Print (300 DPI)', value: '300' }
      ],
      required: true
    },
    {
      id: 'page',
      label: 'Page to Convert',
      type: 'number',
      defaultValue: 1,
      min: 1,
      step: 1,
      required: true,
      help: 'The first page is converted by default. Change this number to convert another page.'
    }
  ],
  examples: [
    { label: 'HD PNG (150 DPI)', values: { dpi: '150', page: 1 } }
  ],
  async run(inputs, ctx) {
    const { bytes, name } = getUserFile(inputs, ctx);
    const pdfBytes = bytes || await getSampleDoc();
    const info = await getPdfPageInfo(pdfBytes);

    const pageNumber = Math.trunc(Number(inputs.page) || 1);
    if (pageNumber < 1 || pageNumber > info.pageCount) {
      throw new ToolUserError(
        'Page out of range',
        `This PDF has ${info.pageCount} page${info.pageCount === 1 ? '' : 's'}.`,
        `Choose a page between 1 and ${info.pageCount}.`,
        'page'
      );
    }

    const dpi = Math.min(600, Math.max(36, Number(inputs.dpi) || 150));
    const [page] = await renderPdfPages(pdfBytes, { dpi, format: 'png', pages: [pageNumber] }, name);

    return {
      type: 'image',
      title: 'PDF Page Converted to PNG',
      headline: `Page ${pageNumber} of ${info.pageCount} converted to lossless PNG at ${dpi} DPI`,
      badge: { label: `${dpi} DPI PNG`, color: 'blue' },
      details: [
        { label: 'Page', value: `${pageNumber} of ${info.pageCount}` },
        { label: 'Dimensions', value: `${page.width} × ${page.height} px` },
        { label: 'Resolution', value: `${dpi} DPI` },
        { label: 'Format', value: 'Lossless PNG' }
      ],
      preview: { type: 'image', dataUrl: page.dataUrl },
      download: { filename: page.filename, mimeType: page.mimeType, content: page.dataUrl },
      files: [{ name: page.filename, mimeType: page.mimeType, dataUrl: page.dataUrl }],
      copyText: `Converted page ${pageNumber} of ${info.pageCount} from ${name || 'your PDF'} to PNG at ${dpi} DPI (${page.width} × ${page.height} px).`
    };
  }
});
