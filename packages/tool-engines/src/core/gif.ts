/**
 * Animated GIF writer. The browser cannot make a GIF (canvas.toDataURL('image/gif') silently returns a PNG), so the
 * file is written here: a median-cut palette per frame (exact when a frame has 256 colours or fewer), LZW
 * compression, and the NETSCAPE2.0 extension so it loops. Transparent pixels are flattened onto white.
 */

export interface GifFrame {
  /** RGBA, row by row, width * height * 4 bytes. */
  rgba: Uint8ClampedArray | Uint8Array;
  /** Overrides the animation's delay for this frame. */
  delayMs?: number;
}

export interface GifOptions {
  delayMs?: number;
  /** Times to repeat after the first play; 0 loops forever. Leave out to play once. */
  loop?: number;
}

export interface Quantized {
  /** r,g,b triples, at most maxColors of them. */
  palette: Uint8Array;
  /** One palette index per pixel. */
  indices: Uint8Array;
}

function flattenOnWhite(rgba: ArrayLike<number>): Uint8Array {
  const n = rgba.length >> 2;
  const rgb = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3];
    for (let c = 0; c < 3; c++) {
      const v = rgba[i * 4 + c];
      rgb[i * 3 + c] = a === 255 ? v : Math.round((v * a + 255 * (255 - a)) / 255);
    }
  }
  return rgb;
}

/** Few colours: keep them exactly. Many: median cut over a 5-bit-per-channel histogram. */
export function quantize(rgba: ArrayLike<number>, maxColors = 256): Quantized {
  const rgb = flattenOnWhite(rgba);
  const n = rgb.length / 3;
  const indices = new Uint8Array(n);

  const exact = new Map<number, number>();
  let tooMany = false;
  for (let i = 0; i < n; i++) {
    const key = (rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2];
    let idx = exact.get(key);
    if (idx === undefined) {
      if (exact.size >= maxColors) { tooMany = true; break; }
      idx = exact.size;
      exact.set(key, idx);
    }
    indices[i] = idx;
  }
  if (!tooMany) {
    const palette = new Uint8Array(Math.max(1, exact.size) * 3);
    for (const [key, idx] of exact) {
      palette[idx * 3] = key >> 16; palette[idx * 3 + 1] = (key >> 8) & 255; palette[idx * 3 + 2] = key & 255;
    }
    return { palette, indices };
  }

  // histogram
  const BINS = 32768;
  const count = new Uint32Array(BINS);
  const sum = new Float64Array(BINS * 3);
  const binOf = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    const bin = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    binOf[i] = bin;
    count[bin]++;
    sum[bin * 3] += r; sum[bin * 3 + 1] += g; sum[bin * 3 + 2] += b;
  }
  const used: number[] = [];
  for (let b = 0; b < BINS; b++) if (count[b]) used.push(b);
  const mean = (bin: number, c: number) => sum[bin * 3 + c] / count[bin];

  type Box = { bins: number[]; pixels: number };
  const boxOf = (bins: number[]): Box => ({ bins, pixels: bins.reduce((s, b) => s + count[b], 0) });
  const boxes: Box[] = [boxOf(used)];
  while (boxes.length < maxColors) {
    let pick = -1;
    for (let i = 0; i < boxes.length; i++) if (boxes[i].bins.length > 1 && (pick < 0 || boxes[i].pixels > boxes[pick].pixels)) pick = i;
    if (pick < 0) break;
    const box = boxes[pick];
    let best = 0, bestRange = -1;
    for (let c = 0; c < 3; c++) {
      let lo = 255, hi = 0;
      for (const b of box.bins) { const v = mean(b, c); if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi - lo > bestRange) { bestRange = hi - lo; best = c; }
    }
    const sorted = box.bins.slice().sort((a, b) => mean(a, best) - mean(b, best));
    let run = 0, cut = 1;
    for (let i = 0; i < sorted.length - 1; i++) {
      run += count[sorted[i]];
      cut = i + 1;
      if (run * 2 >= box.pixels) break;
    }
    boxes.splice(pick, 1, boxOf(sorted.slice(0, cut)), boxOf(sorted.slice(cut)));
  }

  const palette = new Uint8Array(boxes.length * 3);
  boxes.forEach((box, i) => {
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (const b of box.bins) s += sum[b * 3 + c];
      palette[i * 3 + c] = Math.round(s / box.pixels);
    }
  });

  const lut = new Uint8Array(BINS);
  for (const bin of used) {
    const r = mean(bin, 0), g = mean(bin, 1), b = mean(bin, 2);
    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const dr = palette[i * 3] - r, dg = palette[i * 3 + 1] - g, db = palette[i * 3 + 2] - b;
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    lut[bin] = bestIdx;
  }
  for (let i = 0; i < n; i++) indices[i] = lut[binOf[i]];
  return { palette, indices };
}

/** GIF's variable-width LZW. Returns the data sub-blocks (each at most 255 bytes, then a 0 terminator). */
function lzwBlocks(indices: Uint8Array, minCodeSize: number): number[] {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  const out: number[] = [];
  let block: number[] = [];
  let acc = 0, bits = 0;
  const emit = (code: number, size: number) => {
    acc |= code << bits;
    bits += size;
    while (bits >= 8) {
      block.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
      if (block.length === 255) { out.push(255, ...block); block = []; }
    }
  };

  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  let table = new Map<number, number>();
  emit(clear, codeSize);
  let cur = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (cur << 8) | k;
    const found = table.get(key);
    if (found !== undefined) { cur = found; continue; }
    emit(cur, codeSize);
    if (next === 4096) {
      emit(clear, codeSize);
      table = new Map();
      next = eoi + 1;
      codeSize = minCodeSize + 1;
    } else {
      if (next >= 1 << codeSize) codeSize++;
      table.set(key, next++);
    }
    cur = k;
  }
  emit(cur, codeSize);
  emit(eoi, codeSize);
  if (bits > 0) block.push(acc & 255);
  if (block.length) out.push(block.length, ...block);
  out.push(0);
  return out;
}

export function encodeGif(frames: GifFrame[], width: number, height: number, options: GifOptions = {}): Uint8Array {
  if (frames.length === 0) throw new Error('A GIF needs at least one frame.');
  if (width < 1 || height < 1 || width > 65535 || height > 65535) throw new Error('GIF size must be between 1 and 65535 pixels.');
  const out: number[] = [];
  const u16 = (v: number) => out.push(v & 255, (v >> 8) & 255);
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61); // GIF89a
  u16(width); u16(height);
  out.push(0x00, 0, 0); // no global colour table, background 0, aspect 0
  if (options.loop !== undefined) {
    out.push(0x21, 0xff, 11, ...Array.from('NETSCAPE2.0', (ch) => ch.charCodeAt(0)), 3, 1);
    u16(options.loop);
    out.push(0);
  }
  for (const frame of frames) {
    if (frame.rgba.length !== width * height * 4) throw new Error('A frame does not match the GIF size.');
    const { palette, indices } = quantize(frame.rgba);
    const colours = palette.length / 3;
    const tableBits = Math.max(1, Math.ceil(Math.log2(colours)));
    const delay = Math.max(0, Math.round((frame.delayMs ?? options.delayMs ?? 100) / 10));
    out.push(0x21, 0xf9, 4, 0x00); // graphic control: keep previous frame, no transparency
    u16(delay);
    out.push(0, 0);
    out.push(0x2c);
    u16(0); u16(0); u16(width); u16(height);
    out.push(0x80 | (tableBits - 1)); // local colour table
    for (let i = 0; i < palette.length; i++) out.push(palette[i]);
    for (let i = palette.length; i < 3 * (1 << tableBits); i++) out.push(0);
    const minCode = Math.max(2, tableBits);
    out.push(minCode);
    const blocks = lzwBlocks(indices, minCode);
    for (let i = 0; i < blocks.length; i++) out.push(blocks[i]);
  }
  out.push(0x3b);
  return Uint8Array.from(out);
}
