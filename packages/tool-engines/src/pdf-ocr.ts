/**
 * Reads the text of scanned PDF pages (pictures of text) with the Tesseract engine, entirely on this device.
 * The engine, its worker and the English and Hindi language data are served from /ocr in the web app's public folder,
 * so no page is ever sent anywhere and nothing is fetched from a third party. Tesseract runs in its own Web Worker,
 * so the tab stays responsive while pages are read.
 * Browser only.
 */

import { loadPdf } from './pdf-render';

export type OcrLanguage = 'eng' | 'hin+eng';

export interface OcrOptions {
  /** One-based page numbers to read. */
  pages: number[];
  language?: OcrLanguage;
  /** Longest side, in pixels, a page is drawn at before it is read. Bigger reads small print better but is slower. */
  maxSide?: number;
  onProgress?: (done: number, total: number) => void;
}

export function canReadScans(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly === 'object';
}

/** Text of each requested page, keyed by page number. A page with no readable text comes back as an empty string. */
export async function ocrPdfPages(bytes: Uint8Array, options: OcrOptions): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  if (!canReadScans() || options.pages.length === 0) return out;
  const base = `${window.location.origin}/ocr`;
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(options.language ?? 'eng', 1, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    gzip: true,
    cacheMethod: 'none'
  });
  const pdf = await loadPdf(bytes);
  try {
    const maxSide = options.maxSide ?? 2400;
    let done = 0;
    for (const number of options.pages) {
      options.onProgress?.(done++, options.pages.length);
      const page = await pdf.getPage(number);
      const base1 = page.getViewport({ scale: 1 });
      const scale = Math.min(4, maxSide / Math.max(base1.width, base1.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const c = canvas.getContext('2d');
      if (!c) { out.set(number, ''); continue; }
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: c, viewport }).promise;
      const { data } = await worker.recognize(canvas);
      out.set(number, data.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
    options.onProgress?.(options.pages.length, options.pages.length);
  } finally {
    await pdf.destroy();
    await worker.terminate();
  }
  return out;
}
