/**
 * Real PDF rendering + text extraction.
 *
 * PDF-lib can create and mutate PDFs but cannot rasterize them. Every PDF →
 * image/text tool therefore goes through PDF.js here, drawing the *actual*
 * document page into a canvas. Rendering needs a browser canvas; the work
 * happens entirely on the user's device, nothing is uploaded.
 */

export type PdfRasterFormat = 'jpeg' | 'png';

export interface RenderedPdfPage {
  /** 1-based page number in the source document. */
  pageNumber: number;
  width: number;
  height: number;
  /** The page's size in PDF points (1/72 in), so a PDF can be rebuilt from the image at its true size. */
  pointsWidth: number;
  pointsHeight: number;
  mimeType: 'image/jpeg' | 'image/png';
  dataUrl: string;
  filename: string;
}

export interface PdfPageInfo {
  pageCount: number;
  title: string;
  pages: Array<{ width: number; height: number }>;
}

export interface RenderPdfOptions {
  dpi?: number;
  format?: PdfRasterFormat;
  /** 1-based page numbers. Omit to render every page. */
  pages?: number[];
  quality?: number;
  maxPixels?: number;
  /** Called after each page is drawn: (pages done, pages in total). */
  onPage?: (done: number, total: number) => void;
  /**
   * Gets each page as soon as it is drawn, and the page is then NOT kept in the returned list. For a long document this keeps
   * only one page in memory at a time instead of all of them.
   */
  onRendered?: (page: RenderedPdfPage) => void | Promise<void>;
  /**
   * Boxes to paint solid black INTO the page pixels before the image is encoded (canvas pixels, origin top-left).
   * Because they are burned into the pixels, whatever lay beneath cannot be recovered from the output.
   */
  burn?: (page: { pageNumber: number; width: number; height: number }) => Array<{ x: number; y: number; width: number; height: number; label?: string }>;
}

// The worker and static assets are served from the web app's /public folder.
const PDFJS_ASSET_ROOT = '/pdfjs';
const PDFJS_WORKER = '/pdf.worker.min.mjs';

type PdfJsModule = typeof import('pdfjs-dist');

let pdfjsPromise: Promise<PdfJsModule> | null = null;

function assertBrowser(name: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error(
      `${name} runs on your device in the browser. Open the tool in a browser tab to use it — no file is uploaded.`
    );
  }
}

async function getPdfjs(): Promise<PdfJsModule> {
  assertBrowser('PDF processing');
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

function workerOptions() {
  return {
    cMapUrl: `${PDFJS_ASSET_ROOT}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${PDFJS_ASSET_ROOT}/standard_fonts/`,
    isEvalSupported: false,
    useSystemFonts: true
  };
}

export async function loadPdf(bytes: Uint8Array) {
  const pdfjs = await getPdfjs();
  return pdfjs.getDocument({
    // PDF.js takes ownership of the transferred buffer, so hand it a copy.
    data: new Uint8Array(bytes),
    ...workerOptions()
  }).promise;
}

export async function getPdfPageInfo(bytes: Uint8Array): Promise<PdfPageInfo> {
  const doc = await loadPdf(bytes);
  try {
    const meta = await doc.getMetadata().catch(() => null);
    const info = (meta?.info ?? {}) as { Title?: string };
    const pages: Array<{ width: number; height: number }> = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 1 });
      pages.push({ width: Math.round(viewport.width), height: Math.round(viewport.height) });
    }
    return { pageCount: doc.numPages, title: info.Title || '', pages };
  } finally {
    await doc.destroy();
  }
}

/** Extract the real text layer of every page (empty string for image-only pages). */
/**
 * Text extraction must also work outside a browser (known-answer tests and
 * server-side checks), where PDF.js needs its legacy build and no worker.
 * The specifier is computed so bundlers never ship the Node build to users.
 */
async function loadPdfForText(bytes: Uint8Array): Promise<any> {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    return loadPdf(bytes);
  }
  const legacySpecifier = ['pdfjs-dist', 'legacy', 'build', 'pdf.mjs'].join('/');
  const legacy: any = await import(/* webpackIgnore: true */ legacySpecifier);
  return legacy.getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    useSystemFonts: false,
    disableFontFace: true
  }).promise;
}

export async function extractPdfText(bytes: Uint8Array): Promise<{ pageCount: number; title: string; pages: string[] }> {
  const doc = await loadPdfForText(bytes);
  try {
    const meta = await doc.getMetadata().catch(() => null);
    const info = (meta?.info ?? {}) as { Title?: string };
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let current = '';
      for (const item of content.items as Array<{ str?: string; hasEOL?: boolean }>) {
        if (typeof item.str !== 'string') continue;
        current += item.str;
        if (item.hasEOL) {
          lines.push(current.trimEnd());
          current = '';
        }
      }
      if (current.trim()) lines.push(current.trimEnd());
      pages.push(lines.join('\n').replace(/\n{3,}/g, '\n\n').trim());
    }
    return { pageCount: doc.numPages, title: info.Title || '', pages };
  } finally {
    await doc.destroy();
  }
}

function sanitizeBaseName(name: string | undefined, fallback: string): string {
  const base = (name || fallback).replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim();
  return (base || fallback).slice(0, 60).replace(/\s+/g, '-').toLowerCase();
}

/**
 * Rasterize real PDF pages with PDF.js. Each page is drawn into an offscreen
 * canvas at the requested DPI and exported as JPEG or PNG.
 */
export async function renderPdfPages(
  bytes: Uint8Array,
  options: RenderPdfOptions = {},
  sourceName?: string
): Promise<RenderedPdfPage[]> {
  const pdfjs = await getPdfjs();
  const dpi = Math.min(600, Math.max(36, Number(options.dpi) || 150));
  const format: PdfRasterFormat = options.format === 'png' ? 'png' : 'jpeg';
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = typeof options.quality === 'number' ? Math.min(1, Math.max(0.4, options.quality)) : 0.92;
  const maxPixels = options.maxPixels ?? 24_000_000;

  const doc = await pdfjs.getDocument({
    data: new Uint8Array(bytes),
    ...workerOptions()
  }).promise;

  try {
    const requested = options.pages && options.pages.length > 0
      ? options.pages.filter((p) => Number.isFinite(p)).map((p) => Math.trunc(p))
      : Array.from({ length: doc.numPages }, (_, i) => i + 1);

    const pageNumbers = Array.from(new Set(requested)).filter((p) => p >= 1 && p <= doc.numPages);
    if (pageNumbers.length === 0) {
      throw new Error(`That page does not exist. This PDF has ${doc.numPages} page${doc.numPages === 1 ? '' : 's'}.`);
    }

    const base = sanitizeBaseName(sourceName, 'document');
    const rendered: RenderedPdfPage[] = [];
    let doneCount = 0;

    for (const pageNumber of pageNumbers) {
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });

      // Keep huge pages (posters, 300 DPI A0) inside a safe canvas budget.
      let scale = dpi / 72;
      const projected = baseViewport.width * scale * baseViewport.height * scale;
      if (projected > maxPixels) scale = Math.sqrt(maxPixels / (baseViewport.width * baseViewport.height));

      const viewport = page.getViewport({ scale });
      const width = Math.max(1, Math.floor(viewport.width));
      const height = Math.max(1, Math.floor(viewport.height));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { alpha: format === 'png' });
      if (!context) throw new Error('Your browser could not create a canvas to render this PDF.');

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);

      await page.render({ canvasContext: context, viewport }).promise;

      if (options.burn) {
        for (const box of options.burn({ pageNumber, width, height })) {
          context.fillStyle = '#000000';
          context.fillRect(box.x, box.y, box.width, box.height);
          if (box.label) {
            context.fillStyle = '#ffffff';
            context.font = `bold ${Math.max(12, Math.min(40, Math.round(box.height * 0.3)))}px sans-serif`;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(box.label, box.x + box.width / 2, box.y + box.height / 2);
          }
        }
      }

      const dataUrl = format === 'png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', quality);

      // Release the canvas backing store early on large documents.
      canvas.width = 0;
      canvas.height = 0;

      const finished: RenderedPdfPage = {
        pageNumber,
        width,
        height,
        pointsWidth: baseViewport.width,
        pointsHeight: baseViewport.height,
        mimeType,
        dataUrl,
        filename: `${base}-page-${pageNumber}.${format === 'png' ? 'png' : 'jpg'}`
      };
      page.cleanup();
      if (options.onRendered) await options.onRendered(finished);
      else rendered.push(finished);
      doneCount++;
      options.onPage?.(doneCount, pageNumbers.length);
    }

    return rendered;
  } finally {
    await doc.destroy();
  }
}
