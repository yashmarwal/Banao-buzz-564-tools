/**
 * Shrinks the pictures inside a PDF. Almost all of a big PDF is pictures (scans, photos, screenshots), so this is
 * where a 100 MB file becomes a 15 MB one. Text, fonts and links are not touched, so text stays selectable.
 *
 * Every picture is re-encoded as a smaller JPEG, and only kept when the new one is clearly smaller. Photoshop-style CMYK JPEGs are
 * converted to RGB, and JPEG 2000 where the browser can open it. Anything this does not fully understand (masks, odd
 * colour spaces, 16-bit pictures) is left exactly as it was.
 * Browser only: it needs the browser's picture decoder and a canvas.
 */

import { PDFArray, PDFBool, PDFDict, PDFDocument, PDFName, PDFNumber, PDFObject, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

export interface ImageSqueezeOptions {
  /** The longest side, in pixels, a picture may keep. Bigger pictures are scaled down (never up). */
  maxSide: number;
  /** JPEG quality, 0 to 1. */
  quality: number;
  /** Pictures smaller than this many pixels (icons, bullets, logos) are left alone. */
  minPixels?: number;
  onProgress?: (done: number, total: number) => void;
}

export interface ImageSqueezeResult {
  /** Pictures the PDF holds that this can work on. */
  found: number;
  /** Pictures that were replaced by a smaller one. */
  replaced: number;
  /** Bytes the replaced pictures used to take, and take now. */
  before: number;
  after: number;
}

const name = (s: string) => PDFName.of(s);

function numberOf(o: PDFObject | undefined): number | undefined {
  return o instanceof PDFNumber ? o.asNumber() : undefined;
}

/** The one filter a picture uses, or null when it uses a chain this does not handle. */
function singleFilter(dict: PDFDict): string | null | 'none' {
  const f = dict.lookup(name('Filter'));
  if (f === undefined) return 'none';
  if (f instanceof PDFName) return f.decodeText();
  if (f instanceof PDFArray) {
    if (f.size() === 0) return 'none';
    if (f.size() > 1) return null;
    const only = f.lookup(0);
    return only instanceof PDFName ? only.decodeText() : null;
  }
  return null;
}

function decodeParms(dict: PDFDict): PDFDict | undefined {
  const p = dict.lookup(name('DecodeParms')) ?? dict.lookup(name('DP'));
  if (p instanceof PDFDict) return p;
  if (p instanceof PDFArray && p.size() === 1) {
    const only = p.lookup(0);
    return only instanceof PDFDict ? only : undefined;
  }
  return undefined;
}

/** 1 (grey), 3 (RGB), 4 (CMYK) or 0 (anything this does not handle). */
function colourComponents(dict: PDFDict): number {
  const cs = dict.lookup(name('ColorSpace'));
  if (cs instanceof PDFName) {
    const n = cs.decodeText();
    if (n === 'DeviceGray' || n === 'G') return 1;
    if (n === 'DeviceRGB' || n === 'RGB') return 3;
    if (n === 'DeviceCMYK' || n === 'CMYK') return 4;
    return 0;
  }
  if (cs instanceof PDFArray && cs.size() >= 2) {
    const kind = cs.lookup(0);
    if (!(kind instanceof PDFName)) return 0;
    const k = kind.decodeText();
    if (k === 'CalGray') return 1;
    if (k === 'CalRGB') return 3;
    if (k === 'ICCBased') {
      const profile = cs.lookup(1);
      const n = profile instanceof PDFRawStream ? numberOf(profile.dict.lookup(name('N'))) : undefined;
      return n === 1 || n === 3 || n === 4 ? n : 0;
    }
  }
  return 0;
}

/** Undoes PNG-style row filtering (the "predictor" many PDF producers apply before compressing a picture). */
function undoPngPredictor(data: Uint8Array, colours: number, columns: number): Uint8Array | null {
  const rowBytes = columns * colours;
  const stride = rowBytes + 1;
  if (rowBytes <= 0 || data.length % stride !== 0) return null;
  const rows = data.length / stride;
  const out = new Uint8Array(rows * rowBytes);
  const bpp = colours;
  for (let r = 0; r < rows; r++) {
    const kind = data[r * stride];
    const src = r * stride + 1;
    const dst = r * rowBytes;
    const up = dst - rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const x = data[src + i];
      const a = i >= bpp ? out[dst + i - bpp] : 0;
      const b = r > 0 ? out[up + i] : 0;
      const c = r > 0 && i >= bpp ? out[up + i - bpp] : 0;
      let v: number;
      switch (kind) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: return null;
      }
      out[dst + i] = v & 255;
    }
  }
  return out;
}

async function openBitmap(blob: Blob): Promise<ImageBitmap> {
  try {
    // A JPEG inside a PDF is drawn as stored; the browser must not turn it by its camera "orientation" note.
    return await createImageBitmap(blob, { imageOrientation: 'none' } as ImageBitmapOptions);
  } catch {
    return createImageBitmap(blob);
  }
}

/** The raw grey or RGB samples of a picture stored with Flate (or no) compression, or null when it is stored some other way. */
function rawPixelsOf(stream: PDFRawStream, width: number, height: number, expectColours?: 1 | 3): { pixels: Uint8Array; colours: 1 | 3 } | null {
  const dict = stream.dict;
  const filter = singleFilter(dict);
  const colours = expectColours ?? colourComponents(dict);
  if (colours !== 1 && colours !== 3) return null;
  if (filter !== 'FlateDecode' && filter !== 'Fl' && filter !== 'none') return null;
  const bits = numberOf(dict.lookup(name('BitsPerComponent')));
  if (bits !== 8) return null;

  let pixels: Uint8Array = filter === 'none' ? stream.getContents() : decodePDFRawStream(stream).decode();
  const parms = decodeParms(dict);
  const predictor = numberOf(parms?.lookup(name('Predictor'))) ?? 1;
  if (predictor >= 10) {
    const parmColours = numberOf(parms?.lookup(name('Colors'))) ?? 1;
    const columns = numberOf(parms?.lookup(name('Columns'))) ?? 1;
    if (parmColours !== colours || columns !== width) return null;
    const plain = undoPngPredictor(pixels, colours, columns);
    if (!plain) return null;
    pixels = plain;
  } else if (predictor !== 1) {
    return null; // the TIFF predictor is not worth the code: it is rare
  }
  if (pixels.length < width * height * colours) return null;
  return { pixels, colours: colours as 1 | 3 };
}

function toRgba(pixels: Uint8Array, colours: 1 | 3, width: number, height: number, alpha?: Uint8Array | null) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let px = 0, d = 0; d < rgba.length; px++, d += 4) {
    if (colours === 3) {
      rgba[d] = pixels[px * 3]; rgba[d + 1] = pixels[px * 3 + 1]; rgba[d + 2] = pixels[px * 3 + 2];
    } else {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = pixels[px];
    }
    rgba[d + 3] = alpha ? alpha[px] : 255;
  }
  return rgba;
}

/** True when a JPEG carries Photoshop's "Adobe" marker, the way almost every CMYK JPEG in a PDF is written. */
function hasAdobeMarker(jpeg: Uint8Array): boolean {
  let i = 2;
  while (i + 4 < jpeg.length && jpeg[i] === 0xff) {
    const marker = jpeg[i + 1];
    if (marker === 0xda) return false; // start of picture data: no Adobe marker came before it
    const len = (jpeg[i + 2] << 8) | jpeg[i + 3];
    if (marker === 0xee && len >= 7 && jpeg[i + 4] === 0x41 && jpeg[i + 5] === 0x64 && jpeg[i + 6] === 0x6f) return true;
    i += 2 + len;
  }
  return false;
}

/** Photoshop-style CMYK JPEGs are stored inverted and say so with /Decode [1 0 1 0 1 0 1 0]. */
function isInvertedDecode(dict: PDFDict): boolean {
  const d = dict.lookup(name('Decode'));
  if (!(d instanceof PDFArray) || d.size() !== 8) return false;
  for (let i = 0; i < 8; i++) if (numberOf(d.lookup(i)) !== (i % 2 === 0 ? 1 : 0)) return false;
  return true;
}

/** Whether this picture's /Decode array is something this can ignore: none, or the CMYK inversion a browser undoes itself. */
function decodeIsHandled(dict: PDFDict, filter: string | null): boolean {
  if (!dict.has(name('Decode'))) return true;
  return (filter === 'DCTDecode' || filter === 'DCT') && colourComponents(dict) === 4 && isInvertedDecode(dict);
}

/**
 * The picture as the browser can draw it, or null when it cannot be read here. Besides grey and RGB, this reads
 * Photoshop-style CMYK JPEGs (the browser converts them to RGB) and JPEG 2000 where the browser can open it (Safari).
 */
async function readPicture(stream: PDFRawStream, width: number, height: number): Promise<ImageBitmap | null> {
  const dict = stream.dict;
  const filter = singleFilter(dict);
  const colours = colourComponents(dict);

  if (filter === 'JPXDecode') {
    // The colours live inside the file, so there is nothing to check first. Browsers that cannot open it throw.
    return openBitmap(new Blob([stream.getContents() as BlobPart], { type: 'image/jp2' }));
  }
  if (filter === 'DCTDecode' || filter === 'DCT') {
    if (colours === 4) {
      const bytes = stream.getContents();
      if (!isInvertedDecode(dict) || !hasAdobeMarker(bytes)) return null; // any other CMYK layout: colours could shift
      return openBitmap(new Blob([bytes as BlobPart], { type: 'image/jpeg' }));
    }
    if (colours !== 1 && colours !== 3) return null;
    return openBitmap(new Blob([stream.getContents() as BlobPart], { type: 'image/jpeg' }));
  }
  if (colours !== 1 && colours !== 3) return null;
  const raw = rawPixelsOf(stream, width, height);
  if (!raw) return null;
  return createImageBitmap(new ImageData(toRgba(raw.pixels, raw.colours, width, height), width, height));
}

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

/** A canvas that works on the page and, where there is no page (a background worker), off screen. */
function makeCanvas(width: number, height: number): AnyCanvas {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return new OffscreenCanvas(width, height);
}

function canvasToBlob(canvas: AnyCanvas, type: string, quality?: number): Promise<Blob | null> {
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type, quality }).catch(() => null);
  return new Promise((resolve) => (canvas as HTMLCanvasElement).toBlob(resolve, type, quality));
}

async function encodeJpeg(bitmap: ImageBitmap, width: number, height: number, quality: number): Promise<Uint8Array | null> {
  const canvas = makeCanvas(width, height);
  try {
    const c = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!c) return null;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, width, height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    return blob && blob.type === 'image/jpeg' ? new Uint8Array(await blob.arrayBuffer()) : null;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function canSqueezeImages(): boolean {
  const canDraw = typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined';
  return canDraw && typeof createImageBitmap === 'function' && typeof ImageData !== 'undefined';
}

/** Re-encodes the pictures of an open PDF as smaller JPEGs, in place. Only a clearly smaller picture replaces the old one. */
export async function squeezePdfImages(doc: PDFDocument, options: ImageSqueezeOptions): Promise<ImageSqueezeResult> {
  const result: ImageSqueezeResult = { found: 0, replaced: 0, before: 0, after: 0 };
  if (!canSqueezeImages()) return result;
  const minPixels = options.minPixels ?? 60_000;
  const context = doc.context;

  const images: Array<[import('pdf-lib').PDFRef, PDFRawStream]> = [];
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream && obj.dict.get(name('Subtype')) === name('Image')) images.push([ref, obj]);
  }
  result.found = images.length;

  // A picture's transparency lives in a second grey picture (its "soft mask"). That one must stay grey and exact:
  // turning it into a colour JPEG would wreck the transparency. So every picture used as a mask is left alone.
  const maskRefs = new Set<string>();
  for (const [, stream] of images) {
    const soft = stream.dict.get(name('SMask'));
    if (soft) maskRefs.add(String(soft));
  }

  let done = 0;
  for (const [ref, stream] of images) {
    options.onProgress?.(done++, images.length);
    if (maskRefs.has(String(ref))) continue;
    const dict = stream.dict;
    try {
      const width = numberOf(dict.lookup(name('Width')));
      const height = numberOf(dict.lookup(name('Height')));
      if (!width || !height || width * height < minPixels) continue;
      const mask = dict.lookup(name('ImageMask'));
      if ((mask instanceof PDFBool && mask.asBoolean()) || dict.has(name('Mask')) || !decodeIsHandled(dict, singleFilter(dict)) || (numberOf(dict.lookup(name('SMaskInData'))) ?? 0) > 0) continue;

      const oldSize = stream.getContentsSize();
      const bitmap = await readPicture(stream, width, height);
      if (!bitmap) continue;

      const scale = Math.min(1, options.maxSide / Math.max(width, height));
      const newWidth = Math.max(1, Math.round(width * scale));
      const newHeight = Math.max(1, Math.round(height * scale));
      const jpeg = await encodeJpeg(bitmap, newWidth, newHeight, options.quality);
      bitmap.close();
      // Worth it only when clearly smaller: a few percent is not worth losing quality for.
      if (!jpeg || jpeg.length > oldSize * 0.85) continue;

      const replacement: Record<string, unknown> = {
        Type: 'XObject',
        Subtype: 'Image',
        Width: newWidth,
        Height: newHeight,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'DCTDecode',
        Length: jpeg.length
      };
      const soft = dict.get(name('SMask'));
      if (soft) replacement.SMask = soft;
      context.assign(ref, PDFRawStream.of(context.obj(replacement as never) as unknown as PDFDict, jpeg));
      result.replaced++;
      result.before += oldSize;
      result.after += jpeg.length;
    } catch {
      // This one picture could not be read: leave it exactly as it was and carry on with the rest.
    }
    // Let the page breathe so a big file does not freeze the tab.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  options.onProgress?.(images.length, images.length);
  return result;
}

/** Page thumbnails are small previews nobody sees; dropping them is free space. */
export function dropPageThumbnails(doc: PDFDocument): void {
  for (const page of doc.getPages()) page.node.delete(name('Thumb'));
}

export interface ExtractedPicture {
  name: string;
  bytes: Uint8Array;
  mime: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  page: number;
}

export interface ExtractOptions {
  /** Pictures smaller than this many pixels (icons, bullets, rules) are not worth saving. */
  minPixels?: number;
  onProgress?: (done: number, total: number) => void;
}

/**
 * The pictures stored in a PDF, as files. A JPEG is taken out exactly as stored (nothing re-encoded, nothing lost);
 * other pictures are saved as PNG. Pictures stored in a way a browser cannot read (CMYK, scanned-fax formats,
 * JPEG 2000) are counted in `skipped` so the person can be told.
 */
export async function extractPdfPictures(doc: PDFDocument, options: ExtractOptions = {}): Promise<{ pictures: ExtractedPicture[]; skipped: number; total: number }> {
  const minPixels = options.minPixels ?? 0;
  const seen = new Set<string>();
  const found: Array<{ page: number; stream: PDFRawStream }> = [];
  doc.getPages().forEach((page, index) => {
    const xObjects = page.node.Resources()?.lookupMaybe(name('XObject'), PDFDict);
    if (!xObjects) return;
    for (const [, value] of xObjects.entries()) {
      const stream = xObjects.context.lookup(value);
      if (!(stream instanceof PDFRawStream) || stream.dict.get(name('Subtype')) !== name('Image')) continue;
      const key = String(value);
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ page: index + 1, stream });
    }
  });

  const pictures: ExtractedPicture[] = [];
  let skipped = 0;
  const perPage = new Map<number, number>();
  let done = 0;
  for (const { page, stream } of found) {
    options.onProgress?.(done++, found.length);
    const dict = stream.dict;
    const width = numberOf(dict.lookup(name('Width')));
    const height = numberOf(dict.lookup(name('Height')));
    if (!width || !height) { skipped++; continue; }
    if (width * height < minPixels) continue; // too small to be a picture anyone wants: not counted as skipped
    const filter = singleFilter(dict);
    const colours = colourComponents(dict);
    const mask = dict.lookup(name('ImageMask'));
    const isStencil = mask instanceof PDFBool && mask.asBoolean();
    const n = (perPage.get(page) ?? 0) + 1;
    const base = `page-${page}-picture-${n}`;
    try {
      if ((filter === 'DCTDecode' || filter === 'DCT') && (colours === 1 || colours === 3) && !isStencil) {
        perPage.set(page, n);
        pictures.push({ name: `${base}.jpg`, bytes: stream.getContents(), mime: 'image/jpeg', width, height, page });
        continue;
      }
      if (!canSqueezeImages() || isStencil) { skipped++; continue; }
      if (filter === 'JPXDecode' || colours === 4) {
        // CMYK and JPEG 2000: only what the browser itself can open, saved as a normal PNG.
        const bitmap = await readPicture(stream, width, height);
        if (!bitmap) { skipped++; continue; }
        const flat = document.createElement('canvas');
        flat.width = width;
        flat.height = height;
        flat.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
        const flatBlob = await new Promise<Blob | null>((resolve) => flat.toBlob(resolve, 'image/png'));
        flat.width = 0;
        flat.height = 0;
        if (!flatBlob) { skipped++; continue; }
        perPage.set(page, n);
        pictures.push({ name: `${base}.png`, bytes: new Uint8Array(await flatBlob.arrayBuffer()), mime: 'image/png', width, height, page });
        continue;
      }
      const raw = rawPixelsOf(stream, width, height);
      if (!raw) { skipped++; continue; }
      let alpha: Uint8Array | null = null;
      const soft = dict.lookup(name('SMask'));
      if (soft instanceof PDFRawStream && numberOf(soft.dict.lookup(name('Width'))) === width && numberOf(soft.dict.lookup(name('Height'))) === height) {
        alpha = rawPixelsOf(soft, width, height, 1)?.pixels ?? null;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const c = canvas.getContext('2d');
      if (!c) { skipped++; continue; }
      c.putImageData(new ImageData(toRgba(raw.pixels, raw.colours, width, height, alpha), width, height), 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) { skipped++; continue; }
      perPage.set(page, n);
      pictures.push({ name: `${base}.png`, bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png', width, height, page });
    } catch {
      skipped++;
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  options.onProgress?.(found.length, found.length);
  return { pictures, skipped, total: found.length };
}


export interface CompressJob {
  maxSide: number;
  quality: number;
  /** Blank the title, author and the like (the stronger levels do). */
  stripInfo: boolean;
}

export type CompressOutcome =
  | { kind: 'done'; bytes: Uint8Array; pageCount: number; found: number; replaced: number }
  /** A PDF locked against editing: it cannot be changed in place. */
  | { kind: 'locked' };

/** Whether the heavy work can run in a background worker, so the page never freezes while a big file is squeezed. */
export function canCompressInBackground(): boolean {
  return typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
}

/**
 * Shrinks a PDF in a background worker. Resolves null when the worker itself cannot start (the caller then does the
 * same work on the page); a problem with the file itself is thrown, as it would be on the page.
 */
export function compressInBackground(bytes: Uint8Array, job: CompressJob, onProgress?: (phase: 'pictures' | 'saving', done: number, total: number) => void): Promise<CompressOutcome | null> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./pdf-compress.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(null);
      return;
    }
    const finish = () => worker.terminate();
    worker.onmessage = (event: MessageEvent) => {
      const m = event.data;
      if (m.type === 'progress') { onProgress?.(m.phase, m.done, m.total); return; }
      finish();
      if (m.type === 'done') resolve({ kind: 'done', bytes: m.bytes, pageCount: m.pageCount, found: m.found, replaced: m.replaced });
      else if (m.type === 'locked') resolve({ kind: 'locked' });
      else reject(Object.assign(new Error(m.message), { name: m.name }));
    };
    worker.onerror = () => { finish(); resolve(null); };
    // The worker takes its own copy, so the original stays here for the "never bigger" check.
    const copy = bytes.slice();
    worker.postMessage({ bytes: copy, ...job }, [copy.buffer]);
  });
}
