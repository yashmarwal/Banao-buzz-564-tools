import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface PDFFileInfo {
  name: string;
  size: number;
  data: Uint8Array | ArrayBuffer | string; // binary or base64
  pageCount?: number;
}

export interface PDFMergeResult {
  fileName: string;
  totalDocuments: number;
  totalPageCount: number;
  totalSizeBytes: number;
  dataUrl: string;
  pdfBytes: Uint8Array;
}

const samplePdfCache = new Map<string, Uint8Array>();

/**
 * Creates an in-memory test PDF with custom title and styling
 */
export async function createSamplePDF(title: string, bodyText: string, accentColor = rgb(0.06, 0.38, 0.99)): Promise<Uint8Array> {
  const cacheKey = `${title}__${bodyText}`;
  const hit = samplePdfCache.get(cacheKey);
  if (hit) {
    return hit.slice();
  }
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4 in points
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const { width, height } = page.getSize();

  // Top header bar
  page.drawRectangle({
    x: 40,
    y: height - 60,
    width: width - 80,
    height: 4,
    color: accentColor,
  });

  // Title
  page.drawText(title, {
    x: 40,
    y: height - 100,
    size: 22,
    font: fontBold,
    color: rgb(0.07, 0.09, 0.15),
  });

  // Subtitle / Metadata
  page.drawText(`Created Ephemerally on ${new Date().toLocaleDateString()} • Banao Buzz Suite 564`, {
    x: 40,
    y: height - 120,
    size: 10,
    font,
    color: rgb(0.42, 0.45, 0.5),
  });

  // Content Paragraph
  page.drawText(bodyText, {
    x: 40,
    y: height - 160,
    size: 12,
    font,
    color: rgb(0.2, 0.22, 0.26),
    lineHeight: 18,
    maxWidth: width - 80,
  });

  // Footer
  page.drawText('100% In-Browser Privacy • Zero Retention Enforced', {
    x: 40,
    y: 40,
    size: 9,
    font,
    color: rgb(0.6, 0.63, 0.68),
  });

  const saved = await doc.save();
  samplePdfCache.set(cacheKey, saved);
  return saved.slice();
}

/**
 * Merges multiple PDFs into a single document in client memory
 */
export async function mergePDFs(files: PDFFileInfo[], outputName = 'merged-document.pdf'): Promise<PDFMergeResult> {
  if (!files || files.length === 0) {
    throw new Error('Please select or drop at least two PDF files to merge.');
  }

  const mergedDoc = await PDFDocument.create();
  let totalPageCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    let pdfBytes: Uint8Array;

    if (typeof file.data === 'string') {
      // Base64 string
      const base64Data = file.data.includes(',') ? file.data.split(',')[1] : file.data;
      const binaryString = atob(base64Data);
      pdfBytes = new Uint8Array(binaryString.length);
      for (let j = 0; j < binaryString.length; j++) {
        pdfBytes[j] = binaryString.charCodeAt(j);
      }
    } else if (file.data instanceof Uint8Array) {
      pdfBytes = file.data;
    } else if (file.data instanceof ArrayBuffer) {
      pdfBytes = new Uint8Array(file.data);
    } else {
      throw new Error(`File "${file.name}" has invalid binary data.`);
    }

    try {
      const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      const pageIndices = srcDoc.getPageIndices();
      const copiedPages = await mergedDoc.copyPages(srcDoc, pageIndices);
      copiedPages.forEach((page) => mergedDoc.addPage(page));
      totalPageCount += pageIndices.length;
    } catch (err: any) {
      throw new Error(`Failed to parse PDF "${file.name}": ${err.message || 'Corrupted or encrypted PDF'}`);
    }
  }

  const mergedPdfBytes = await mergedDoc.save();
  
  // Convert to base64 Data URL for client download and embedded preview
  let binary = '';
  const len = mergedPdfBytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(mergedPdfBytes[i]);
  }
  const base64 = btoa(binary);
  const dataUrl = `data:application/pdf;base64,${base64}`;

  return {
    fileName: outputName,
    totalDocuments: files.length,
    totalPageCount,
    totalSizeBytes: mergedPdfBytes.length,
    dataUrl,
    pdfBytes: mergedPdfBytes
  };
}
