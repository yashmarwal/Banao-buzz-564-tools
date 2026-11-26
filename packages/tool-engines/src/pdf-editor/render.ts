import { BASELINE, LINE_HEIGHT, linesOf } from './export';
import { FONT_STACKS, type EditorElement, type TextElement } from './types';

/**
 * Draws elements onto a canvas. The same code paints the editing view and, at a higher scale, the page picture that a
 * blacked-out page is saved as, so what you see is what the file contains.
 */

export type ImageLookup = (src: string) => CanvasImageSource | null;

export function fontCss(el: Pick<TextElement, 'font' | 'bold' | 'italic' | 'size'>, scale = 1): string {
  return `${el.italic ? 'italic ' : ''}${el.bold ? 'bold ' : ''}${el.size * scale}px ${FONT_STACKS[el.font]}`;
}

/** The box a piece of text needs: as wide as its longest line, as tall as its lines. */
export function measureTextBox(ctx: CanvasRenderingContext2D, el: Pick<TextElement, 'text' | 'font' | 'bold' | 'italic' | 'size'>): { w: number; h: number } {
  ctx.save();
  ctx.font = fontCss(el);
  const lines = linesOf(el.text);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width), 0);
  ctx.restore();
  return { w: Math.max(12, Math.ceil(widest) + 2), h: Math.max(el.size * LINE_HEIGHT, lines.length * el.size * LINE_HEIGHT) };
}

export function drawElement(ctx: CanvasRenderingContext2D, el: EditorElement, scale: number, image: ImageLookup): void {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
  ctx.rotate((el.rotation * Math.PI) / 180);
  ctx.globalAlpha = el.kind === 'redact' ? 1 : Math.min(1, Math.max(0, el.opacity));

  if (el.kind === 'text') {
    ctx.font = fontCss(el);
    ctx.fillStyle = el.color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = el.align;
    const x = el.align === 'left' ? -el.w / 2 : el.align === 'right' ? el.w / 2 : 0;
    linesOf(el.text).forEach((line, i) => ctx.fillText(line, x, -el.h / 2 + i * el.size * LINE_HEIGHT + el.size * BASELINE));
  } else if (el.kind === 'image') {
    const img = image(el.src);
    if (img) ctx.drawImage(img, -el.w / 2, -el.h / 2, el.w, el.h);
  } else if (el.kind === 'mark') {
    ctx.fillStyle = el.color;
    if (el.style === 'highlight') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
    } else {
      const t = Math.max(0.5, el.thickness);
      ctx.fillRect(-el.w / 2, el.style === 'underline' ? el.h / 2 - t : -t / 2, el.w, t);
    }
  } else {
    ctx.fillStyle = el.fill;
    ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
  }
  ctx.restore();
}

export function drawElements(ctx: CanvasRenderingContext2D, elements: EditorElement[], scale: number, image: ImageLookup): void {
  for (const el of elements) drawElement(ctx, el, scale, image);
}

/** Draw text alone, unturned and fully solid, as a transparent picture at `pixelScale` times its size (for letters a PDF font lacks). */
export function textToCanvas(el: TextElement, pixelScale = 3): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(el.w * pixelScale));
  canvas.height = Math.max(1, Math.ceil(el.h * pixelScale));
  const ctx = canvas.getContext('2d')!;
  drawElement(ctx, { ...el, x: 0, y: 0, rotation: 0, opacity: 1 }, pixelScale, () => null);
  return canvas;
}
