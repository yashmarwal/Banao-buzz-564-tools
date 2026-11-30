/**
 * A small report writer on top of pdf-lib (already used by the PDF tools): A4 pages, a cover band, sections, rules,
 * chips and timelines, with text that wraps, pages that break cleanly, and a footer with page numbers on every page.
 *
 * Fonts: pdf-lib can only draw the standard fonts' characters (Latin letters, digits, common punctuation and accents).
 * Anything else is written as "?", so a PDF always opens; the CSV exports keep every character.
 */
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb, type RGB } from 'pdf-lib';

export const PAGE_WIDTH = 595.28; // A4 in points
export const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = 62; // above the footer

export const PALETTE = {
  ink: rgb(0.09, 0.07, 0.15),
  muted: rgb(0.42, 0.4, 0.49),
  line: rgb(0.86, 0.83, 0.78),
  track: rgb(0.94, 0.92, 0.88),
  cream: rgb(1, 0.965, 0.91),
  sun: rgb(1, 0.784, 0.239),
  mint: rgb(0.33, 0.78, 0.6),
  sky: rgb(0.45, 0.72, 1),
  coral: rgb(1, 0.42, 0.357),
  white: rgb(1, 1, 1)
};

/** Colours for days and chips, in turn. */
export const ACCENTS: RGB[] = [PALETTE.sun, PALETTE.mint, PALETTE.sky, PALETTE.coral];

/** Standard PDF fonts only draw these characters; anything else becomes "?". Line breaks and tabs become spaces. */
export function pdfText(value: string): string {
  return String(value)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF€‘’“”•–—…]/g, '?');
}

type Font = 'regular' | 'bold';

export class ReportWriter {
  private page!: PDFPage;
  private y = 0;
  private readonly pages: PDFPage[] = [];

  private constructor(private readonly doc: PDFDocument, private readonly regular: PDFFont, private readonly bold: PDFFont, private readonly footer: string) {}

  static async create(footer: string): Promise<ReportWriter> {
    const doc = await PDFDocument.create();
    doc.setTitle(footer);
    doc.setProducer('Banao Buzz');
    const writer = new ReportWriter(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), footer);
    writer.newPage();
    return writer;
  }

  private newPage(): void {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pages.push(this.page);
    this.y = PAGE_HEIGHT - MARGIN;
  }

  /** Make room for `height` points, starting a new page when there is not enough. */
  ensure(height: number): void {
    if (this.y - height < BOTTOM) this.newPage();
  }

  /** Words wrapped to a width. A word too long for the width is cut by characters. */
  wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const words = pdfText(text).trim().split(/\s+/).filter(Boolean);
    const out: string[] = [];
    let line = '';
    for (const word of words) {
      const joined = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(joined, size) <= width) {
        line = joined;
        continue;
      }
      if (line) out.push(line);
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > width && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    if (line || out.length === 0) out.push(line);
    return out;
  }

  /** Lines of text, wrapped, each on its own baseline. Returns the height used. */
  text(value: string, opts: { font?: Font; size?: number; color?: RGB; x?: number; width?: number } = {}): number {
    const font = opts.font === 'bold' ? this.bold : this.regular;
    const size = opts.size ?? 10.5;
    const leading = size * 1.42;
    const x = opts.x ?? MARGIN;
    const width = opts.width ?? CONTENT;
    const lines = this.wrap(value, font, size, width);
    for (const line of lines) {
      this.ensure(leading);
      this.page.drawText(line, { x, y: this.y - size, size, font, color: opts.color ?? PALETTE.ink });
      this.y -= leading;
    }
    return lines.length * leading;
  }

  /** Height a text would take, without drawing it. */
  measure(value: string, opts: { font?: Font; size?: number; width?: number } = {}): number {
    const font = opts.font === 'bold' ? this.bold : this.regular;
    const size = opts.size ?? 10.5;
    return this.wrap(value, font, size, opts.width ?? CONTENT).length * size * 1.42;
  }

  gap(height: number): void {
    this.ensure(height);
    this.y -= height;
  }

  rule(color: RGB = PALETTE.line): void {
    this.ensure(14);
    this.page.drawLine({ start: { x: MARGIN, y: this.y - 4 }, end: { x: PAGE_WIDTH - MARGIN, y: this.y - 4 }, thickness: 0.8, color });
    this.y -= 14;
  }

  /** A small coloured label. Returns its width, and does not move down the page unless `advance` is set. */
  chip(label: string, fill: RGB, opts: { advance?: boolean; x?: number } = {}): number {
    const size = 9;
    const width = this.bold.widthOfTextAtSize(pdfText(label), size) + 16;
    const x = opts.x ?? MARGIN;
    if (opts.advance !== false) this.ensure(24);
    const top = opts.advance === false ? this.y : this.y;
    this.page.drawRectangle({ x, y: top - 19, width, height: 16, color: fill, borderColor: PALETTE.ink, borderWidth: 1 });
    this.page.drawText(pdfText(label), { x: x + 8, y: top - 14, size, font: this.bold, color: PALETTE.ink });
    if (opts.advance !== false) this.y -= 24;
    return width;
  }

  /** A section title with a rule under it. */
  section(title: string): void {
    this.gap(10);
    this.text(title.toUpperCase(), { font: 'bold', size: 9.5, color: PALETTE.muted });
    this.rule(PALETTE.ink);
  }

  /** The first page's header: a coloured band with the title, a subtitle and a few facts. */
  cover(title: string, facts: string[], subtitle?: string): void {
    const bandHeight = 236;
    this.page.drawRectangle({ x: 0, y: PAGE_HEIGHT - bandHeight, width: PAGE_WIDTH, height: bandHeight, color: PALETTE.sun });
    this.page.drawRectangle({ x: 0, y: PAGE_HEIGHT - bandHeight - 6, width: PAGE_WIDTH, height: 6, color: PALETTE.ink });
    this.y = PAGE_HEIGHT - 52;
    this.text(pdfText(title).slice(0, 90), { font: 'bold', size: 28, color: PALETTE.ink });
    if (subtitle) this.text(subtitle, { size: 13, color: PALETTE.ink });
    this.gap(10);
    for (const fact of facts) this.text(fact, { size: 10.5, color: PALETTE.ink });
    this.y = PAGE_HEIGHT - bandHeight - 36;
  }

  /** Every page gets the footer line and "Page n of N". */
  async save(): Promise<Uint8Array> {
    const total = this.pages.length;
    this.pages.forEach((page, i) => {
      page.drawLine({ start: { x: MARGIN, y: 44 }, end: { x: PAGE_WIDTH - MARGIN, y: 44 }, thickness: 0.6, color: PALETTE.line });
      page.drawText(pdfText(this.footer), { x: MARGIN, y: 30, size: 8, font: this.regular, color: PALETTE.muted });
      const label = `Page ${i + 1} of ${total}`;
      const width = this.regular.widthOfTextAtSize(label, 8);
      page.drawText(label, { x: PAGE_WIDTH - MARGIN - width, y: 30, size: 8, font: this.regular, color: PALETTE.muted });
    });
    return this.doc.save();
  }

  /** Drawing positions a timeline needs: where a block starts, and the page it is on. */
  mark(): { page: PDFPage; y: number } {
    return { page: this.page, y: this.y };
  }

  /** Draws a vertical line from a mark down to the current position (only on the same page). */
  verticalFrom(start: { page: PDFPage; y: number }, x: number, color: RGB): void {
    if (start.page !== this.page) return;
    this.page.drawLine({ start: { x, y: start.y }, end: { x, y: this.y }, thickness: 1.4, color });
  }

  /** A dot on a timeline, centred at `y` on the current page. */
  dotAt(x: number, y: number, fill: RGB): void {
    this.page.drawCircle({ x, y, size: 4.2, color: fill, borderColor: PALETTE.ink, borderWidth: 1 });
  }

  /** Draws text at an exact position on the current page, without moving down (for timelines and tables). */
  at(value: string, x: number, offset: number, opts: { font?: Font; size?: number; color?: RGB; width?: number; right?: boolean } = {}): void {
    const font = opts.font === 'bold' ? this.bold : this.regular;
    const size = opts.size ?? 10;
    const text = pdfText(value);
    const drawX = opts.right ? x - font.widthOfTextAtSize(text, size) : x;
    this.page.drawText(text, { x: drawX, y: this.y - offset - size, size, font, color: opts.color ?? PALETTE.ink });
  }

  /** A square checkbox, ticked when `done`. */
  checkbox(x: number, offset: number, done: boolean): void {
    const top = this.y - offset;
    this.page.drawRectangle({ x, y: top - 9, width: 9, height: 9, color: done ? PALETTE.mint : PALETTE.white, borderColor: PALETTE.ink, borderWidth: 1 });
    if (done) {
      this.page.drawLine({ start: { x: x + 2, y: top - 4.5 }, end: { x: x + 4, y: top - 7 }, thickness: 1.4, color: PALETTE.ink });
      this.page.drawLine({ start: { x: x + 4, y: top - 7 }, end: { x: x + 7.5, y: top - 2 }, thickness: 1.4, color: PALETTE.ink });
    }
  }

  /** A bar for a share of something (0 to 1), drawn at the current line. */
  bar(x: number, width: number, share: number, fill: RGB): void {
    this.ensure(16);
    this.page.drawRectangle({ x, y: this.y - 12, width, height: 9, color: PALETTE.track });
    if (share > 0) this.page.drawRectangle({ x, y: this.y - 12, width: Math.max(2, width * Math.min(1, share)), height: 9, color: fill });
    this.y -= 16;
  }

  get contentWidth(): number {
    return CONTENT;
  }

  get marginLeft(): number {
    return MARGIN;
  }

  /** Space left on the current page before the footer. */
  get room(): number {
    return this.y - BOTTOM;
  }

  /** Move down by `height` on the current line without drawing. Used after positioned drawing. */
  advance(height: number): void {
    this.ensure(height);
    this.y -= height;
  }

  /** Sets the current line to a position on this page (used after positioned drawing). */
  setY(y: number): void {
    this.y = y;
  }

  get currentY(): number {
    return this.y;
  }
}
