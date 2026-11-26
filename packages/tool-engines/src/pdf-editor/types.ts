/**
 * The PDF editor's model. Everything a person places on a page is an "element" with a position, a size, a turn and an
 * opacity. Positions are in PDF points (1/72 inch) on the page as it is DISPLAYED, with the origin at the top-left and
 * y growing downwards. An element's box (x, y, w, h) is turned about its own centre by `rotation` degrees clockwise.
 */

export type Font = 'Helvetica' | 'Times' | 'Courier';

/** Where a repeated element (a watermark, a header, a logo on every page) appears. */
export interface Repeat {
  pages: 'all' | 'custom';
  /** "1,3,5-8" when pages is "custom". */
  custom?: string;
  /** Fill the page with copies in a grid instead of a single one. */
  tile?: boolean;
  /** Space between tiles, in points. */
  gap?: number;
}

interface Base {
  id: string;
  /** The page it was placed on, counting from 0. */
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise, about the centre. */
  rotation: number;
  /** 0 (invisible) to 1 (solid). */
  opacity: number;
  /** A locked element cannot be moved or edited by accident. */
  locked?: boolean;
  /** Show it on more than one page. Only text and images can repeat. */
  repeat?: Repeat;
}

export interface TextElement extends Base {
  kind: 'text';
  text: string;
  font: Font;
  bold: boolean;
  italic: boolean;
  size: number;
  color: string;
  align: 'left' | 'center' | 'right';
}

export interface ImageElement extends Base {
  kind: 'image';
  /** A PNG or JPEG as a data address. */
  src: string;
  mime: 'image/png' | 'image/jpeg';
  /** Width divided by height of the picture. */
  aspect: number;
  lockAspect: boolean;
  /** What it is, for the layer list. */
  label: 'image' | 'logo' | 'signature';
}

/** A highlight, an underline or a strike-through across a region. */
export interface MarkElement extends Base {
  kind: 'mark';
  style: 'highlight' | 'underline' | 'strike';
  color: string;
  /** Line thickness for underline and strike-through, in points. */
  thickness: number;
}

/** A region that is blacked out for good: the page it is on is turned into a picture when the file is saved. */
export interface RedactElement extends Base {
  kind: 'redact';
  fill: string;
}

export type EditorElement = TextElement | ImageElement | MarkElement | RedactElement;

export interface PageSize {
  /** The page as displayed, in points. */
  width: number;
  height: number;
}

export const MIN_SIZE = 4;

export const FONT_STACKS: Record<Font, string> = {
  Helvetica: 'Helvetica, Arial, "Liberation Sans", sans-serif',
  Times: '"Times New Roman", Times, "Liberation Serif", serif',
  Courier: '"Courier New", Courier, "Liberation Mono", monospace'
};

export function newId(): string {
  return `el-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

/** "1,3,5-8" as a sorted list of page numbers (counting from 1) that exist, or null when the text is not understood. */
export function parsePageList(text: string, pageCount: number): number[] | null {
  const out = new Set<number>();
  for (const raw of text.split(',')) {
    const part = raw.trim();
    if (part === '') continue;
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!m) return null;
    const from = Number(m[1]);
    const to = m[2] === undefined ? from : Number(m[2]);
    if (from < 1 || to < from || to > pageCount) return null;
    for (let p = from; p <= to; p += 1) out.add(p);
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}

/** Does this element show on this page (counting from 0)? */
export function appearsOnPage(el: EditorElement, page: number, pageCount: number): boolean {
  if (el.page === page) return true;
  if (!el.repeat || (el.kind !== 'text' && el.kind !== 'image')) return false;
  if (el.repeat.pages === 'all') return true;
  const list = parsePageList(el.repeat.custom ?? '', pageCount);
  return !!list && list.includes(page + 1);
}
