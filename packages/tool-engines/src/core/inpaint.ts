/**
 * Fills a rectangle of an image from the pixels around it. This is how the watermark eraser removes a mark: it
 * does not blur or fade the mark, it rebuilds that area. The fill is interpolated between the surrounding edges,
 * blended by a few relaxation passes, then given matching grain so it does not read as a smooth patch. Where the
 * area touches the edge of the picture (a corner stamp), the missing side is estimated by carrying on the trend of
 * the opposite side. It works best on plain or smoothly shaded backgrounds; a mark across fine detail leaves a soft area.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InpaintOptions {
  /** Relaxation passes. */
  iterations?: number;
  /** Add grain that matches the surroundings (default true). Deterministic, so a repeat run gives the same pixels. */
  noise?: boolean;
}

const MAX_WORK = 60_000_000; // pixels * passes: keeps one big region from freezing the tab
const TREND_SPAN = 8; // how many pixels back from the edge the trend is measured over
const TREND_KEEP = 0.85; // carry on most of the trend, not all of it, so a stray edge cannot run away
const TREND_LIMIT = 48; // and never by more than this many levels across the area

/** Edits `rgba` in place. Only colour inside the rectangle changes; alpha never does. */
export function inpaintRect(rgba: Uint8ClampedArray, width: number, height: number, rect: Rect, options: InpaintOptions = {}): void {
  const x0 = Math.max(0, Math.floor(rect.x));
  const y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(width, Math.ceil(rect.x + rect.w));
  const y1 = Math.min(height, Math.ceil(rect.y + rect.h));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return;

  const hasL = x0 > 0, hasR = x1 < width, hasT = y0 > 0, hasB = y1 < height;
  const at = (x: number, y: number, c: number) => rgba[(y * width + x) * 4 + c];

  // Nothing around it to learn from: use the region's own average.
  if (!hasL && !hasR && !hasT && !hasB) {
    const avg = [0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) avg[c] += at(x0 + x, y0 + y, c);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) rgba[((y0 + y) * width + x0 + x) * 4 + c] = Math.round(avg[c] / (w * h));
    return;
  }

  // The four edges of colour around the area: real pixels where there are some, otherwise (picture edge) an estimate.
  const left = new Float32Array(h * 3), right = new Float32Array(h * 3), top = new Float32Array(w * 3), bottom = new Float32Array(w * 3);
  if (hasL) for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) left[y * 3 + c] = at(x0 - 1, y0 + y, c);
  if (hasR) for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) right[y * 3 + c] = at(x1, y0 + y, c);
  if (hasT) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) top[x * 3 + c] = at(x0 + x, y0 - 1, c);
  if (hasB) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) bottom[x * 3 + c] = at(x0 + x, y1, c);

  /** Average change per pixel just outside an edge, moving away from the area: the trend to carry across it. */
  const trend = (count: number, room: number, pixel: (i: number, step: number, c: number) => number, c: number) => {
    const span = Math.min(TREND_SPAN, room);
    if (span < 1) return 0;
    let sum = 0;
    for (let i = 0; i < count; i++) sum += (pixel(i, 0, c) - pixel(i, span, c)) / span;
    return sum / count;
  };
  const carry = (base: Float32Array, out: Float32Array, count: number, across: number, room: number, pixel: (i: number, step: number, c: number) => number) => {
    for (let c = 0; c < 3; c++) {
      const slope = trend(count, room, pixel, c);
      const change = Math.max(-TREND_LIMIT, Math.min(TREND_LIMIT, slope * TREND_KEEP * (across + 1)));
      for (let i = 0; i < count; i++) out[i * 3 + c] = Math.min(255, Math.max(0, base[i * 3 + c] + change));
    }
  };
  // `pixel(i, step, c)`: the i-th pixel along an edge, `step` pixels further out from the area.
  if (hasL && !hasR) carry(left, right, h, w, x0 - 1, (i, s, c) => at(x0 - 1 - s, y0 + i, c));
  if (hasR && !hasL) carry(right, left, h, w, width - x1 - 1, (i, s, c) => at(x1 + s, y0 + i, c));
  if (hasT && !hasB) carry(top, bottom, w, h, y0 - 1, (i, s, c) => at(x0 + i, y0 - 1 - s, c));
  if (hasB && !hasT) carry(bottom, top, w, h, height - y1 - 1, (i, s, c) => at(x0 + i, y1 + s, c));

  const horizontal = hasL || hasR;
  const vertical = hasT || hasB;

  const buf = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let total = 0, parts = 0;
        if (horizontal) {
          const t = (x + 1) / (w + 1);
          total += left[y * 3 + c] * (1 - t) + right[y * 3 + c] * t; parts++;
        }
        if (vertical) {
          const t = (y + 1) / (h + 1);
          total += top[x * 3 + c] * (1 - t) + bottom[x * 3 + c] * t; parts++;
        }
        buf[(y * w + x) * 3 + c] = total / parts;
      }
    }
  }

  // Relaxation: each pixel moves toward the average of its neighbours, which melts the seams into the surroundings.
  const passes = Math.max(0, Math.min(options.iterations ?? 30, Math.floor(MAX_WORK / (w * h))));
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 3; c++) {
          let total = 0, n = 0;
          // left, right, up, down: inside the area use the working copy, at its edge the surrounding colour, off the picture nothing
          if (x > 0) { total += buf[(y * w + x - 1) * 3 + c]; n++; } else if (horizontal) { total += left[y * 3 + c]; n++; }
          if (x < w - 1) { total += buf[(y * w + x + 1) * 3 + c]; n++; } else if (horizontal) { total += right[y * 3 + c]; n++; }
          if (y > 0) { total += buf[((y - 1) * w + x) * 3 + c]; n++; } else if (vertical) { total += top[x * 3 + c]; n++; }
          if (y < h - 1) { total += buf[((y + 1) * w + x) * 3 + c]; n++; } else if (vertical) { total += bottom[x * 3 + c]; n++; }
          if (n) buf[(y * w + x) * 3 + c] = total / n;
        }
      }
    }
  }

  const sigma = options.noise === false ? 0 : grainAround(rgba, width, x0, y0, x1, y1, hasL, hasR, hasT, hasB);
  const amp = sigma * Math.sqrt(3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = amp ? hash01(x0 + x, y0 + y) * amp : 0;
      const o = ((y0 + y) * width + x0 + x) * 4;
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.round(buf[(y * w + x) * 3 + c] + n);
    }
  }
}

/** Deterministic noise in [-1, 1] for a pixel. */
function hash01(x: number, y: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

/** How grainy the pixels just outside the region are: the average step between neighbours along its edges. */
function grainAround(rgba: Uint8ClampedArray, width: number, x0: number, y0: number, x1: number, y1: number, hasL: boolean, hasR: boolean, hasT: boolean, hasB: boolean): number {
  const luma = (x: number, y: number) => {
    const o = (y * width + x) * 4;
    return (rgba[o] + rgba[o + 1] + rgba[o + 2]) / 3;
  };
  let total = 0, n = 0;
  const row = (y: number) => { for (let x = x0; x < x1 - 1; x++) { total += Math.abs(luma(x, y) - luma(x + 1, y)); n++; } };
  const col = (x: number) => { for (let y = y0; y < y1 - 1; y++) { total += Math.abs(luma(x, y) - luma(x, y + 1)); n++; } };
  if (hasT) row(y0 - 1);
  if (hasB) row(y1);
  if (hasL) col(x0 - 1);
  if (hasR) col(x1);
  if (n === 0) return 0;
  return Math.min(14, (total / n) * 0.886); // mean |difference| of two normal samples is about 1.13 * sigma
}
