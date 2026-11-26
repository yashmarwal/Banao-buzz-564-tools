import { BlendMode, PDFArray, PDFDict, PDFDocument, PDFFont, PDFImage, PDFPage, PDFRef, PDFStream, StandardFonts, degrees, rgb, type PDFObject } from 'pdf-lib';
import { appearsOnPage, type EditorElement, type Font, type ImageElement, type MarkElement, type TextElement } from './types';

/** Shared with the on-screen renderer so what you see is what is saved. */
export const LINE_HEIGHT = 1.2;
export const BASELINE = 0.86;

export interface FlatPage { png: Uint8Array }
export interface RasterText { png: Uint8Array }

export interface ExportOptions {
  /** Draws a whole page, as displayed, with the given elements on it, to a PNG. Needed only for pages with a redaction. */
  flattenPage?: (pageIndex: number, placed: EditorElement[]) => Promise<FlatPage>;
  /** Draws text the PDF's built-in fonts cannot print (Hindi, emoji) as a transparent PNG at 3x the element's size. */
  rasterText?: (el: TextElement) => Promise<RasterText>;
}

export class ExportError extends Error {}

/* ---------------------------------------------------------------------------------------------- small helpers */

export function parseColor(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return rgb(0, 0, 0);
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 1));

function standardFontName(font: Font, bold: boolean, italic: boolean): StandardFonts {
  if (font === 'Times') return bold ? (italic ? StandardFonts.TimesRomanBoldItalic : StandardFonts.TimesRomanBold) : italic ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman;
  if (font === 'Courier') return bold ? (italic ? StandardFonts.CourierBoldOblique : StandardFonts.CourierBold) : italic ? StandardFonts.CourierOblique : StandardFonts.Courier;
  return bold ? (italic ? StandardFonts.HelveticaBoldOblique : StandardFonts.HelveticaBold) : italic ? StandardFonts.HelveticaOblique : StandardFonts.Helvetica;
}

/** Can the built-in font print every character of this text? */
export function canPrint(font: PDFFont, text: string): boolean {
  for (const ch of text) {
    if (ch === '\n') continue;
    try { font.encodeText(ch); } catch { return false; }
  }
  return true;
}

/** Normalise the typed text the way the screen does: tidy line endings, curly look-alikes left as they are. */
export function linesOf(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

/** A page's geometry: the visible box, its turn, and how a point on the displayed page maps to the PDF's own space. */
interface PageGeometry {
  box: { x: number; y: number; width: number; height: number };
  turn: 0 | 90 | 180 | 270;
  /** The page as displayed. */
  width: number;
  height: number;
}

function geometryOf(page: PDFPage): PageGeometry {
  const box = page.getCropBox();
  const turn = ((((Math.round(page.getRotation().angle / 90) * 90) % 360) + 360) % 360) as 0 | 90 | 180 | 270;
  const sideways = turn === 90 || turn === 270;
  return { box, turn, width: sideways ? box.height : box.width, height: sideways ? box.width : box.height };
}

/** A point on the displayed page (top-left origin) as a point in the PDF's user space. */
function toUser(g: PageGeometry, vx: number, vy: number): { x: number; y: number } {
  const W = g.box.width;
  const H = g.box.height;
  let ux: number; let uy: number;
  switch (g.turn) {
    case 90: ux = vy; uy = vx; break;
    case 180: ux = W - vx; uy = vy; break;
    case 270: ux = W - vy; uy = H - vx; break;
    default: ux = vx; uy = H - vy;
  }
  return { x: g.box.x + ux, y: g.box.y + uy };
}

/**
 * Where to draw something that, on the displayed page, has its box centre at (cx, cy) and is turned `theta` degrees
 * clockwise: the bottom-left corner of the (unturned) shape, offset from its centre by (ox, oy) in its own frame, and
 * the counter-clockwise angle pdf-lib wants.
 */
function anchorFor(g: PageGeometry, cx: number, cy: number, theta: number, ox: number, oy: number) {
  const c = toUser(g, cx, cy);
  const phi = g.turn - theta; // counter-clockwise, in the PDF's y-up space
  const a = (phi * Math.PI) / 180;
  return {
    x: c.x + ox * Math.cos(a) - oy * Math.sin(a),
    y: c.y + ox * Math.sin(a) + oy * Math.cos(a),
    phi
  };
}

/** Every top-left position at which an element is drawn on a page: one, or a grid when it is tiled. */
export function placementsOf(el: EditorElement, pageW: number, pageH: number): Array<{ x: number; y: number }> {
  if (!el.repeat?.tile) return [{ x: el.x, y: el.y }];
  const gap = Math.max(0, el.repeat.gap ?? 40);
  const sx = Math.max(8, el.w + gap);
  const sy = Math.max(8, el.h + gap);
  // line the grid up with the element's own position, and cover the page edge to edge
  const x0 = el.x - Math.ceil(el.x / sx) * sx;
  const y0 = el.y - Math.ceil(el.y / sy) * sy;
  const out: Array<{ x: number; y: number }> = [];
  for (let y = y0; y < pageH + sy; y += sy) {
    for (let x = x0; x < pageW + sx; x += sx) {
      out.push({ x, y });
      if (out.length >= 400) return out;
    }
  }
  return out;
}

/** The elements on one page, in stacking order, with tiles expanded into separate copies. */
export function placedOnPage(elements: EditorElement[], page: number, pageCount: number, pageW: number, pageH: number): EditorElement[] {
  const out: EditorElement[] = [];
  for (const el of elements) {
    if (!appearsOnPage(el, page, pageCount)) continue;
    for (const at of placementsOf(el, pageW, pageH)) out.push({ ...el, x: at.x, y: at.y, repeat: undefined } as EditorElement);
  }
  return out;
}

/* ---------------------------------------------------------------------------------------------- drawing */

class Fonts {
  private cache = new Map<string, PDFFont>();
  constructor(private doc: PDFDocument) {}
  async get(el: TextElement): Promise<PDFFont> {
    const name = standardFontName(el.font, el.bold, el.italic);
    let f = this.cache.get(name);
    if (!f) { f = await this.doc.embedFont(name); this.cache.set(name, f); }
    return f;
  }
}

class Pictures {
  private cache = new Map<string, PDFImage>();
  constructor(private doc: PDFDocument) {}
  async get(src: string, mime: string): Promise<PDFImage> {
    let img = this.cache.get(src);
    if (!img) {
      const comma = src.indexOf(',');
      const bytes = Uint8Array.from(atob(src.slice(comma + 1)), (c) => c.charCodeAt(0));
      img = mime === 'image/jpeg' ? await this.doc.embedJpg(bytes) : await this.doc.embedPng(bytes);
      this.cache.set(src, img);
    }
    return img;
  }
  async fromBytes(bytes: Uint8Array): Promise<PDFImage> { return this.doc.embedPng(bytes); }
}

async function drawText(page: PDFPage, g: PageGeometry, el: TextElement, fonts: Fonts, pics: Pictures, opts: ExportOptions) {
  const font = await fonts.get(el);
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  if (!canPrint(font, el.text)) {
    if (!opts.rasterText) throw new ExportError('This text has letters the PDF font cannot print.');
    const { png } = await opts.rasterText(el);
    const img = await pics.fromBytes(png);
    const a = anchorFor(g, cx, cy, el.rotation, -el.w / 2, -el.h / 2);
    page.drawImage(img, { x: a.x, y: a.y, width: el.w, height: el.h, rotate: degrees(a.phi), opacity: clamp01(el.opacity) });
    return;
  }
  const color = parseColor(el.color);
  const lh = el.size * LINE_HEIGHT;
  linesOf(el.text).forEach((line, i) => {
    if (line === '') return;
    const width = font.widthOfTextAtSize(line, el.size);
    const lx = el.align === 'center' ? (el.w - width) / 2 : el.align === 'right' ? el.w - width : 0;
    // the line's baseline-left point, in the element's own frame (origin at its centre, y up)
    const ox = -el.w / 2 + lx;
    const oy = el.h / 2 - (i * lh + el.size * BASELINE);
    const a = anchorFor(g, cx, cy, el.rotation, ox, oy);
    page.drawText(line, { x: a.x, y: a.y, size: el.size, font, color, rotate: degrees(a.phi), opacity: clamp01(el.opacity) });
  });
}

async function drawImage(page: PDFPage, g: PageGeometry, el: ImageElement, pics: Pictures) {
  const img = await pics.get(el.src, el.mime);
  const a = anchorFor(g, el.x + el.w / 2, el.y + el.h / 2, el.rotation, -el.w / 2, -el.h / 2);
  page.drawImage(img, { x: a.x, y: a.y, width: el.w, height: el.h, rotate: degrees(a.phi), opacity: clamp01(el.opacity) });
}

function drawMark(page: PDFPage, g: PageGeometry, el: MarkElement) {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const color = parseColor(el.color);
  const opacity = clamp01(el.opacity);
  if (el.style === 'highlight') {
    const a = anchorFor(g, cx, cy, el.rotation, -el.w / 2, -el.h / 2);
    // Multiply, like a real highlighter: the text underneath stays dark and readable
    page.drawRectangle({ x: a.x, y: a.y, width: el.w, height: el.h, color, opacity, rotate: degrees(a.phi), blendMode: BlendMode.Multiply });
    return;
  }
  const t = Math.max(0.5, el.thickness);
  const oy = el.style === 'underline' ? -el.h / 2 : -t / 2;
  const a = anchorFor(g, cx, cy, el.rotation, -el.w / 2, oy);
  page.drawRectangle({ x: a.x, y: a.y, width: el.w, height: t, color, opacity, rotate: degrees(a.phi) });
}

/**
 * Delete every object that nothing in the file points to any more. pdf-lib only takes a removed page out of the page
 * list: its text, its pictures and its scans stay in the saved file as unused objects, where specialist tools can still
 * dig them out. For a black-out that would defeat the point, so after a page is replaced everything unreachable goes.
 */
export function pruneUnreachable(doc: PDFDocument): number {
  const ctx = doc.context;
  const keep = new Set<string>();
  const stack: PDFObject[] = [];
  const push = (o: unknown) => { if (o) stack.push(o as PDFObject); };
  push(ctx.trailerInfo.Root);
  push(ctx.trailerInfo.Info);
  push(ctx.trailerInfo.Encrypt);
  while (stack.length) {
    const o = stack.pop()!;
    if (o instanceof PDFRef) {
      if (keep.has(o.tag)) continue;
      keep.add(o.tag);
      push(ctx.lookup(o));
    } else if (o instanceof PDFStream) {
      push(o.dict);
    } else if (o instanceof PDFDict) {
      for (const v of o.values()) push(v);
    } else if (o instanceof PDFArray) {
      for (let i = 0; i < o.size(); i += 1) push(o.get(i));
    }
  }
  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (!keep.has(ref.tag)) { ctx.delete(ref); removed += 1; }
  }
  return removed;
}

/* ---------------------------------------------------------------------------------------------- the whole file */

/**
 * Apply every element to the PDF and return the new file. Pages without a redaction keep their real content (text stays
 * selectable) and the edits are added on top. A page WITH a redaction is turned into one picture, boxes burned in, so
 * nothing underneath can be recovered.
 */
export async function applyEdits(pdfBytes: Uint8Array, elements: EditorElement[], opts: ExportOptions = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const fonts = new Fonts(doc);
  const pics = new Pictures(doc);
  const pageCount = doc.getPageCount();
  let flattened = false;

  for (let i = 0; i < pageCount; i += 1) {
    const page = doc.getPage(i);
    const g = geometryOf(page);
    const placed = placedOnPage(elements, i, pageCount, g.width, g.height);
    if (placed.length === 0) continue;

    if (placed.some((el) => el.kind === 'redact')) {
      if (!opts.flattenPage) throw new ExportError('Blacking out needs the page turned into a picture, which only the editor in your browser can do.');
      const { png } = await opts.flattenPage(i, placed);
      const flat = await pics.fromBytes(png);
      const fresh = doc.insertPage(i, [g.width, g.height]);
      fresh.drawImage(flat, { x: 0, y: 0, width: g.width, height: g.height });
      doc.removePage(i + 1);
      flattened = true;
      continue;
    }

    for (const el of placed) {
      if (el.kind === 'text') await drawText(page, g, el, fonts, pics, opts);
      else if (el.kind === 'image') await drawImage(page, g, el, pics);
      else if (el.kind === 'mark') drawMark(page, g, el);
    }
  }
  if (flattened) pruneUnreachable(doc);
  return doc.save();
}
