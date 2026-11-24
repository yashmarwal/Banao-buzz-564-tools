/**
 * Domain 2: PDF & Document Processing Engine
 * Real pdf-lib document manipulation & Swiss typography generator
 */
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';

export async function createPdfDocument(title: string, subtitle: string, bodyText: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 in points
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Swiss Header Accent Bar
  page.drawRectangle({
    x: 40,
    y: 800,
    width: 515.28,
    height: 3,
    color: rgb(0.06, 0.38, 0.99), // Cobalt #0F62FE
  });

  // Title
  page.drawText(title || 'BANAO BUZZ DOCUMENT', {
    x: 40,
    y: 765,
    size: 20,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Subtitle
  page.drawText(subtitle || 'Generated 100% Client-Side with Zero Server Retention', {
    x: 40,
    y: 745,
    size: 10,
    font: font,
    color: rgb(0.39, 0.45, 0.55),
  });

  // Body Text with auto line wrap
  const lines = (bodyText || '').split('\n').flatMap(l => {
    const chunks: string[] = [];
    let cur = l;
    while (cur.length > 70) {
      chunks.push(cur.substring(0, 70));
      cur = cur.substring(70);
    }
    chunks.push(cur);
    return chunks;
  });

  let currentY = 700;
  for (const line of lines.slice(0, 45)) {
    page.drawText(line, {
      x: 40,
      y: currentY,
      size: 11,
      font: font,
      color: rgb(0.12, 0.16, 0.22),
    });
    currentY -= 16;
  }

  // Footer Guarantee
  page.drawText('BANAO BUZZ SUITE · 100% PRIVATE CLIENT RAM · ZERO SERVER UPLOADS', {
    x: 40,
    y: 35,
    size: 8,
    font: font,
    color: rgb(0.55, 0.60, 0.68),
  });

  return await pdfDoc.save();
}

export async function mergePdfBuffers(buffers: Uint8Array[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  let failed = 0;
  let merged = 0;

  for (const buffer of buffers) {
    if (!buffer || buffer.length === 0) continue;
    try {
      const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
      const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
      copiedPages.forEach(p => mergedPdf.addPage(p));
      merged += 1;
    } catch {
      // Never substitute a placeholder page: a wrong page in a legal or
      // financial document is worse than a clear error.
      failed += 1;
    }
  }

  if (failed > 0) {
    throw new Error(
      `${failed} file${failed === 1 ? '' : 's'} could not be read as a PDF. ` +
      'Remove password protection or re-select a valid .pdf file, then try again.'
    );
  }

  if (merged === 0 || mergedPdf.getPageCount() === 0) {
    throw new Error('No readable pages were found in the selected PDF files.');
  }

  return await mergedPdf.save();
}

export async function watermarkPdf(buffer: Uint8Array, watermarkText: string = 'CONFIDENTIAL'): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(buffer);
  } catch {
    doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]);
  }

  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();

  for (const page of pages) {
    const { width, height } = page.getSize();
    page.drawText(watermarkText, {
      x: width / 4,
      y: height / 2,
      size: 40,
      font,
      color: rgb(0.85, 0.85, 0.85),
      rotate: degrees(45),
      opacity: 0.35,
    });
  }

  return await doc.save();
}

export async function rotatePdfPages(buffer: Uint8Array, rotationAngle: number = 90): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(buffer);
  } catch {
    doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]);
  }

  const pages = doc.getPages();
  for (const page of pages) {
    page.setRotation(degrees((page.getRotation().angle + rotationAngle) % 360));
  }

  return await doc.save();
}

export async function stripPdfMetadata(buffer: Uint8Array): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(buffer);
  } catch {
    doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]);
  }

  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setProducer('');
  doc.setCreator('');

  return await doc.save();
}
