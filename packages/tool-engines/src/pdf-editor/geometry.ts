import { MIN_SIZE, type EditorElement, type PageSize } from './types';

export interface Point { x: number; y: number }

const RAD = Math.PI / 180;

export function centerOf(el: Pick<EditorElement, 'x' | 'y' | 'w' | 'h'>): Point {
  return { x: el.x + el.w / 2, y: el.y + el.h / 2 };
}

/** Turn a point about another point, clockwise on a y-down page. */
export function rotatePoint(p: Point, about: Point, degrees: number): Point {
  const a = degrees * RAD;
  const dx = p.x - about.x;
  const dy = p.y - about.y;
  return { x: about.x + dx * Math.cos(a) - dy * Math.sin(a), y: about.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

/** The four corners as drawn (after the turn): top-left, top-right, bottom-right, bottom-left. */
export function cornersOf(el: EditorElement): Point[] {
  const c = centerOf(el);
  return [
    { x: el.x, y: el.y },
    { x: el.x + el.w, y: el.y },
    { x: el.x + el.w, y: el.y + el.h },
    { x: el.x, y: el.y + el.h }
  ].map((p) => rotatePoint(p, c, el.rotation));
}

/** Is a point on the element? `slop` widens thin things (an underline) so they are easy to grab. */
export function hitTest(el: EditorElement, p: Point, slop = 0): boolean {
  const local = rotatePoint(p, centerOf(el), -el.rotation);
  const padY = Math.max(slop, el.h < 12 ? (12 - el.h) / 2 : 0);
  return local.x >= el.x - slop && local.x <= el.x + el.w + slop && local.y >= el.y - padY && local.y <= el.y + el.h + padY;
}

/** The topmost element under a point on this page (later in the list is on top). */
export function topElementAt(elements: EditorElement[], p: Point, visible: (el: EditorElement) => boolean, slop = 0): EditorElement | null {
  for (let i = elements.length - 1; i >= 0; i -= 1) {
    const el = elements[i];
    if (visible(el) && !el.locked && hitTest(el, p, slop)) return el;
  }
  return null;
}

export type Handle = 'nw' | 'ne' | 'se' | 'sw' | 'rotate';

/** Where each handle sits on the page. The rotate handle floats above the top edge. */
export function handlePositions(el: EditorElement, rotateOffset = 24): Record<Handle, Point> {
  const [nw, ne, se, sw] = cornersOf(el);
  const c = centerOf(el);
  const top = rotatePoint({ x: c.x, y: el.y - rotateOffset }, c, el.rotation);
  return { nw, ne, se, sw, rotate: top };
}

/** Which handle (if any) is under a point. `reach` is the grab radius in points. */
export function handleAt(el: EditorElement, p: Point, reach: number, rotateOffset = 24): Handle | null {
  const pos = handlePositions(el, rotateOffset);
  const order: Handle[] = ['rotate', 'nw', 'ne', 'se', 'sw'];
  for (const h of order) if (Math.hypot(p.x - pos[h].x, p.y - pos[h].y) <= reach) return h;
  return null;
}

const OPPOSITE: Record<'nw' | 'ne' | 'se' | 'sw', 'nw' | 'ne' | 'se' | 'sw'> = { nw: 'se', ne: 'sw', se: 'nw', sw: 'ne' };

/**
 * Drag a corner to a point. The opposite corner stays where it is, however the element is turned. With `keepAspect`
 * the shape keeps its proportions. Returns only the changed box (x, y, w, h); the turn is unchanged.
 */
export function resizeFromHandle(el: EditorElement, handle: 'nw' | 'ne' | 'se' | 'sw', to: Point, keepAspect: boolean): Pick<EditorElement, 'x' | 'y' | 'w' | 'h'> {
  const pos = handlePositions(el);
  const anchor = pos[OPPOSITE[handle]];
  // the pointer, as seen from the anchor, in the element's own (unturned) directions
  const rel = rotatePoint(to, anchor, -el.rotation);
  let dx = rel.x - anchor.x;
  let dy = rel.y - anchor.y;
  const signX = handle === 'ne' || handle === 'se' ? 1 : -1;
  const signY = handle === 'sw' || handle === 'se' ? 1 : -1;
  let w = Math.max(MIN_SIZE, dx * signX);
  let h = Math.max(MIN_SIZE, dy * signY);
  if (keepAspect && el.w > 0 && el.h > 0) {
    const ratio = el.w / el.h;
    if (w / ratio > h) h = w / ratio;
    else w = h * ratio;
  }
  dx = w * signX;
  dy = h * signY;
  // the new centre, in page space
  const centreLocal = { x: anchor.x + dx / 2, y: anchor.y + dy / 2 };
  const centre = rotatePoint(centreLocal, anchor, el.rotation);
  return { x: centre.x - w / 2, y: centre.y - h / 2, w, h };
}

/** The turn (in degrees, 0 to 360) that points the rotate handle at a point. `snap` rounds to steps of that many degrees. */
export function rotationToward(el: EditorElement, to: Point, snap = 0): number {
  const c = centerOf(el);
  let deg = (Math.atan2(to.y - c.y, to.x - c.x) / RAD) + 90;
  if (snap > 0) deg = Math.round(deg / snap) * snap;
  return ((deg % 360) + 360) % 360;
}

/** Keep an element on the page: at least `keep` points of it stay inside, so it can never be lost off the edge. */
export function keepOnPage(el: Pick<EditorElement, 'x' | 'y' | 'w' | 'h'>, page: PageSize, keep = 12): { x: number; y: number } {
  return {
    x: Math.min(page.width - keep, Math.max(keep - el.w, el.x)),
    y: Math.min(page.height - keep, Math.max(keep - el.h, el.y))
  };
}

/** Centre guides for dragging: if the element's centre is within `tolerance` of the page's centre lines, snap to them. */
export function snapToPage(el: Pick<EditorElement, 'x' | 'y' | 'w' | 'h'>, page: PageSize, tolerance = 5): { x: number; y: number; guideX: boolean; guideY: boolean } {
  let { x, y } = el;
  let guideX = false;
  let guideY = false;
  if (Math.abs(x + el.w / 2 - page.width / 2) <= tolerance) { x = page.width / 2 - el.w / 2; guideX = true; }
  if (Math.abs(y + el.h / 2 - page.height / 2) <= tolerance) { y = page.height / 2 - el.h / 2; guideY = true; }
  return { x, y, guideX, guideY };
}

/** Place a box of a given size in the middle of a page. */
export function centeredBox(w: number, h: number, page: PageSize): { x: number; y: number; w: number; h: number } {
  return { x: (page.width - w) / 2, y: (page.height - h) / 2, w, h };
}

/** Scale a picture to fit inside a box of at most `maxW` x `maxH`, keeping its proportions. */
export function fitWithin(aspect: number, maxW: number, maxH: number): { w: number; h: number } {
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) { h = maxH; w = h * aspect; }
  return { w, h };
}
