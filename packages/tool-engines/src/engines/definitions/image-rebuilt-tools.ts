/**
 * Three image tools that used to pretend and now work: Bulk Image Format Converter (every file, delivered as a ZIP),
 * GIF Maker (a real animated GIF, written by core/gif.ts) and Watermark Eraser (fills the areas you mark from their
 * surroundings, core/inpaint.ts). Every file is decoded for real: one that cannot be read is reported by name, never
 * replaced by a made-up picture.
 */
import { defineTool, ToolUserError } from '../../core/define-tool';
import { decodeImage, canvasToBytes, bytesToDataUrl, imageBytesOf } from '../../core/image-canvas-helper';
import { createZip } from '../../core/zip';
import { encodeGif } from '../../core/gif';
import { inpaintRect } from '../../core/inpaint';

const IMAGE_ACCEPT = 'image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif';

type Picked = { bytes: Uint8Array; name: string };

/** Every file the person chose, in order. */
function pickedImages(inputs: any, ctx: any): Picked[] {
  const raw: any[] = Array.isArray(ctx?.files) && ctx.files.length > 0
    ? ctx.files
    : Array.isArray(inputs?.__uploadedFiles) && inputs.__uploadedFiles.length > 0
      ? inputs.__uploadedFiles
      : Array.isArray(inputs?.file) ? inputs.file : inputs?.file ? [inputs.file] : [];
  const picked: Picked[] = [];
  for (const f of raw) {
    const bytes = imageBytesOf(f);
    if (bytes && bytes.length > 0) picked.push({ bytes, name: typeof f?.name === 'string' && f.name ? f.name : `image-${picked.length + 1}` });
  }
  return picked;
}

export const pickedImagesOf = pickedImages;
const stem = (name: string) => name.replace(/\.[^.\\/]+$/, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'image';
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function newCanvas(width: number, height: number): { canvas: HTMLCanvasElement; c2d: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c2d = canvas.getContext('2d', { willReadFrequently: true });
  if (!c2d) throw new ToolUserError('Your browser cannot edit images', 'The drawing surface needed to edit pictures is not available.', 'Try a current version of Chrome, Edge, Firefox or Safari.');
  return { canvas, c2d };
}

/**
 * Image Compressor with many files: each picture is re-encoded, a picture that would come out bigger keeps its original,
 * and everything is delivered as one ZIP with a per-file table. One file keeps the single-picture path in media-image.ts.
 */
export async function compressManyImages(files: { bytes: Uint8Array; name: string }[], mime: string, quality: number, ctx?: any): Promise<any> {
  if (files.length > 100) {
    throw new ToolUserError('That is a lot of images', `You added ${files.length} images. The limit is 100 at a time so your browser keeps up.`, 'Compress them in batches of 100 or fewer.', 'file');
  }
  const ext = mime === 'image/webp' ? 'webp' : 'jpg';
  const used = new Set<string>();
  const unique = (name: string) => { let n = name, i = 2; while (used.has(n)) n = name.replace(/(\.[^.]+)$/, `-${i++}$1`); used.add(n); return n; };
  const done: { name: string; bytes: Uint8Array; before: number; kept: boolean }[] = [];
  const skipped: { name: string; reason: string }[] = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    ctx?.onProgress?.(i / files.length, `Compressing ${i + 1} of ${files.length}`);
    try {
      const { img, width, height } = await decodeImage(f.bytes, f.name);
      const { canvas, c2d } = newCanvas(width, height);
      if (mime === 'image/jpeg') { c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, width, height); }
      c2d.drawImage(img, 0, 0);
      const bytes = await canvasToBytes(canvas, mime, quality);
      const kept = bytes.length >= f.bytes.length;
      done.push(kept
        ? { name: unique(f.name), bytes: f.bytes, before: f.bytes.length, kept: true }
        : { name: unique(`${stem(f.name)}.${ext}`), bytes, before: f.bytes.length, kept: false });
    } catch (err) {
      if (err instanceof ToolUserError && err.title.startsWith('This browser cannot save')) throw err;
      skipped.push({ name: f.name, reason: err instanceof ToolUserError ? err.message : 'It could not be read as an image.' });
    }
    await tick();
  }
  if (done.length === 0) {
    throw new ToolUserError('No image could be compressed', skipped.map((s) => s.reason).join(' '), 'Check that the files are pictures (JPG, PNG, WebP or GIF).', 'file');
  }
  const before = done.reduce((n, d) => n + d.before, 0);
  const after = done.reduce((n, d) => n + d.bytes.length, 0);
  const pct = Math.round(((before - after) / before) * 100);
  const outName = 'compressed-images.zip';
  const outUrl = bytesToDataUrl(createZip(done.map((d) => ({ name: d.name, data: d.bytes }))), 'application/zip');
  const details = [
    { label: 'Compressed', value: `${done.length} of ${files.length} images` },
    { label: 'Size before → after', value: `${formatBytes(before)} → ${formatBytes(after)}` }
  ];
  if (skipped.length) details.push({ label: 'Skipped', value: skipped.map((s) => `${s.name} (${s.reason})`).join('; ') });
  return {
    batch: true,
    view: {
      headline: `${done.length} images: ${formatBytes(before)} → ${formatBytes(after)}${pct > 0 ? ` (${pct}% smaller)` : ''}`,
      subheadline: 'Pictures that could not get smaller are kept exactly as they were.',
      badge: pct > 0 ? `-${pct}%` : 'No change',
      details,
      table: {
        headers: ['File', 'Before', 'After'],
        rows: done.map((d) => [d.name, formatBytes(d.before), d.kept ? `${formatBytes(d.bytes.length)} (kept)` : formatBytes(d.bytes.length)]),
        collapsible: true,
        defaultExpanded: done.length <= 8
      },
      download: { filename: outName, mimeType: 'application/zip', content: outUrl },
      files: [{ name: outName, mimeType: 'application/zip', dataUrl: outUrl }],
      copyText: `Compressed ${done.length} images from ${formatBytes(before)} to ${formatBytes(after)}.`
    }
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Bulk Image Format Converter
// ---------------------------------------------------------------------------------------------------------------------
export const bulkImageConverterTool = defineTool({
  id: 'bulk-image-format-converter',
  slug: 'bulk-image-format-converter',
  title: 'Bulk Image Format Converter',
  summary: 'Convert many images to JPG, PNG or WebP at once and download them together in one ZIP.',
  category: 'Image & Media',
  categoryId: 'image-media',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'file',
      label: 'Upload Images',
      type: 'file',
      accept: IMAGE_ACCEPT,
      multiple: true,
      required: false,
      help: 'Add as many images as you like. Each one is converted on your device. An animated GIF converts its first picture.'
    },
    {
      id: 'targetFormat',
      label: 'Convert To',
      type: 'select',
      defaultValue: 'webp',
      options: [
        { label: 'WebP (small files, modern browsers)', value: 'webp' },
        { label: 'JPEG (works everywhere)', value: 'jpg' },
        { label: 'PNG (lossless, keeps transparency)', value: 'png' }
      ],
      required: true
    },
    {
      id: 'quality',
      label: 'Quality (JPEG and WebP)',
      type: 'number',
      defaultValue: 85,
      min: 40,
      max: 100,
      step: 5,
      unit: '%',
      required: false,
      help: 'Lower is smaller. PNG is always lossless and ignores this.'
    }
  ],
  examples: [
    { label: 'To WebP', values: { targetFormat: 'webp', quality: 85 } },
    { label: 'To JPEG', values: { targetFormat: 'jpg', quality: 90 } }
  ],
  async run(inputs, ctx) {
    const files = pickedImages(inputs, ctx);
    if (files.length === 0) {
      throw new ToolUserError('Add your images', 'Choose the images you want to convert.', 'Tap the upload box and select one or more images. You can pick many at once.', 'file');
    }
    if (files.length > 100) {
      throw new ToolUserError('That is a lot of images', `You added ${files.length} images. The limit is 100 at a time so your browser keeps up.`, 'Convert them in batches of 100 or fewer.', 'file');
    }
    const fmt: 'webp' | 'jpg' | 'png' = inputs.targetFormat === 'png' ? 'png' : inputs.targetFormat === 'jpg' ? 'jpg' : 'webp';
    const mime = fmt === 'png' ? 'image/png' : fmt === 'jpg' ? 'image/jpeg' : 'image/webp';
    const quality = clamp(Number(inputs.quality) || 85, 40, 100) / 100;

    const done: { name: string; bytes: Uint8Array; before: number; width: number; height: number }[] = [];
    const skipped: { name: string; reason: string }[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      ctx?.onProgress?.(i / files.length, `Converting ${i + 1} of ${files.length}`);
      try {
        const { img, width, height } = await decodeImage(f.bytes, f.name);
        const { canvas, c2d } = newCanvas(width, height);
        if (fmt === 'jpg') { c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, width, height); } // JPEG has no transparency
        c2d.drawImage(img, 0, 0);
        const bytes = await canvasToBytes(canvas, mime, quality);
        done.push({ name: `${stem(f.name)}.${fmt}`, bytes, before: f.bytes.length, width, height });
      } catch (err) {
        // The browser cannot write this format at all: every file would fail the same way, so say so once.
        if (err instanceof ToolUserError && err.title.startsWith('This browser cannot save')) throw err;
        skipped.push({ name: f.name, reason: err instanceof ToolUserError ? err.message : 'It could not be read as an image.' });
      }
      await tick();
    }
    if (done.length === 0) {
      throw new ToolUserError('No image could be converted', skipped.map((s) => s.reason).join(' '), 'Check that the files are pictures (JPG, PNG, WebP or GIF).', 'file');
    }

    const label = fmt === 'jpg' ? 'JPEG' : fmt.toUpperCase();
    const single = done.length === 1;
    const outName = single ? done[0].name : `converted-${fmt}-images.zip`;
    const outMime = single ? mime : 'application/zip';
    const outBytes = single ? done[0].bytes : createZip(done.map((d) => ({ name: d.name, data: d.bytes })));
    const outUrl = bytesToDataUrl(outBytes, outMime);
    const before = done.reduce((s, d) => s + d.before, 0);
    const after = done.reduce((s, d) => s + d.bytes.length, 0);

    const details = [
      { label: 'Converted', value: `${done.length} of ${files.length} image${files.length === 1 ? '' : 's'} to ${label}` },
      { label: 'Size before → after', value: `${formatBytes(before)} → ${formatBytes(after)}` },
      { label: 'Download', value: single ? outName : `${outName} (${done.length} files)` }
    ];
    if (skipped.length > 0) details.push({ label: 'Skipped', value: skipped.map((s) => `${s.name} (${s.reason})`).join('; ') });

    return {
      title: single ? 'Image converted' : 'Images converted',
      headline: single ? `Converted to ${label}` : `Converted ${done.length} images to ${label}`,
      badge: label,
      details,
      table: done.length > 1 ? {
        headers: ['File', 'Dimensions', 'Before', 'After'],
        rows: done.map((d, i) => [d.name, `${d.width} × ${d.height}`, formatBytes(d.before), formatBytes(d.bytes.length)]),
        collapsible: true,
        defaultExpanded: done.length <= 8
      } : undefined,
      preview: { type: 'image', dataUrl: bytesToDataUrl(done[0].bytes, mime) },
      download: { filename: outName, mimeType: outMime, content: outUrl },
      files: [{ name: outName, mimeType: outMime, dataUrl: outUrl }],
      copyText: `Converted ${done.length} image${done.length === 1 ? '' : 's'} to ${label}.`
    };
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// GIF Maker
// ---------------------------------------------------------------------------------------------------------------------
export const gifMakerTool = defineTool({
  id: 'gif-maker-from-images',
  slug: 'gif-maker-from-images',
  title: 'GIF Maker',
  summary: 'Turn two or more pictures into an animated GIF that loops. The pictures play in the order you list them.',
  category: 'Image & Media',
  categoryId: 'image-media',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'file',
      label: 'Upload Pictures (the frames)',
      type: 'file',
      accept: IMAGE_ACCEPT,
      multiple: true,
      required: false,
      help: 'Add at least two pictures. Use the arrows to put them in order. Every frame is fitted inside the first picture\'s shape.'
    },
    {
      id: 'frameDelayMs',
      label: 'Time per Picture',
      type: 'number',
      defaultValue: 300,
      min: 20,
      max: 5000,
      step: 10,
      unit: 'ms',
      required: true,
      help: '1000 ms is one second. Lower is faster.'
    },
    {
      id: 'maxWidth',
      label: 'GIF Width',
      type: 'number',
      defaultValue: 480,
      min: 64,
      max: 1200,
      step: 8,
      unit: 'px',
      required: true,
      help: 'Smaller makes a lighter file that is easier to share.'
    },
    {
      id: 'loop',
      label: 'Playback',
      type: 'select',
      defaultValue: 'forever',
      options: [
        { label: 'Loop forever', value: 'forever' },
        { label: 'Play once', value: 'once' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Quick flip (150 ms)', values: { frameDelayMs: 150, maxWidth: 480, loop: 'forever' } },
    { label: 'Slideshow (1 second)', values: { frameDelayMs: 1000, maxWidth: 640, loop: 'forever' } }
  ],
  async run(inputs, ctx) {
    const files = pickedImages(inputs, ctx);
    if (files.length < 2) {
      throw new ToolUserError('Add at least two pictures', files.length === 1 ? 'A GIF is several pictures shown one after another, and you added only one.' : 'A GIF is several pictures shown one after another.', 'Add two or more pictures. They play in the order listed.', 'file');
    }
    if (files.length > 100) {
      throw new ToolUserError('Too many pictures', `You added ${files.length} pictures. A GIF can have up to 100 frames here.`, 'Use fewer pictures.', 'file');
    }
    const delayMs = clamp(Math.round(Number(inputs.frameDelayMs) || 300), 20, 5000);

    const first = await decodeImage(files[0].bytes, files[0].name);
    const width = Math.max(1, Math.round(Math.min(first.width, clamp(Number(inputs.maxWidth) || 480, 64, 1200))));
    const height = Math.max(1, Math.round((first.height * width) / first.width));
    if (width * height * files.length > 60_000_000) {
      throw new ToolUserError('Those frames are too big together', `${files.length} frames at ${width} × ${height} px need more memory than a browser tab can safely use.`, 'Lower the GIF width or use fewer pictures.', 'maxWidth');
    }

    const frames: { rgba: Uint8ClampedArray }[] = [];
    for (let i = 0; i < files.length; i++) {
      ctx?.onProgress?.(i / files.length, `Preparing frame ${i + 1} of ${files.length}`);
      const { img, width: iw, height: ih } = i === 0 ? first : await decodeImage(files[i].bytes, files[i].name);
      const { c2d } = newCanvas(width, height);
      c2d.fillStyle = '#ffffff';
      c2d.fillRect(0, 0, width, height);
      const scale = Math.min(width / iw, height / ih); // fit inside, never cut anything off
      const dw = iw * scale, dh = ih * scale;
      c2d.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      frames.push({ rgba: c2d.getImageData(0, 0, width, height).data });
      await tick();
    }

    ctx?.onProgress?.(0.9, 'Writing the GIF');
    await tick();
    const gif = encodeGif(frames, width, height, { delayMs, loop: inputs.loop === 'once' ? undefined : 0 });
    const url = bytesToDataUrl(gif, 'image/gif');
    const totalSeconds = (delayMs * frames.length) / 1000;

    return {
      title: 'GIF ready',
      headline: `Your GIF: ${frames.length} pictures, ${width} × ${height} px`,
      badge: 'GIF',
      details: [
        { label: 'Frames', value: frames.length },
        { label: 'Time per picture', value: `${delayMs} ms` },
        { label: 'One full play', value: `${totalSeconds.toFixed(totalSeconds < 10 ? 1 : 0)} seconds` },
        { label: 'Playback', value: inputs.loop === 'once' ? 'Plays once' : 'Loops forever' },
        { label: 'File size', value: formatBytes(gif.length) }
      ],
      preview: { type: 'image', dataUrl: url },
      download: { filename: 'animation.gif', mimeType: 'image/gif', content: url },
      files: [{ name: 'animation.gif', mimeType: 'image/gif', dataUrl: url }],
      copyText: `Made a ${frames.length}-frame animated GIF (${width} × ${height} px).`
    };
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Watermark Eraser
// ---------------------------------------------------------------------------------------------------------------------
type Region = { x: number; y: number; w: number; h: number };

/** Boxes from the picker are fractions of the picture (0 to 1). Anything malformed is dropped. */
export function normalizeRegions(value: unknown): Region[] {
  if (!Array.isArray(value)) return [];
  const out: Region[] = [];
  for (const r of value) {
    const x = Number(r?.x), y = Number(r?.y), w = Number(r?.w), h = Number(r?.h);
    if (![x, y, w, h].every(Number.isFinite)) continue;
    const x0 = clamp(x, 0, 1), y0 = clamp(y, 0, 1);
    const x1 = clamp(x + w, 0, 1), y1 = clamp(y + h, 0, 1);
    if (x1 - x0 > 0.002 && y1 - y0 > 0.002) out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  return out.slice(0, 8);
}

export const imageWatermarkEraserTool = defineTool({
  id: 'image-watermark-eraser',
  slug: 'image-watermark-eraser',
  title: 'Image Watermark Eraser',
  summary: 'Draw a box over a watermark, date stamp or logo and it is filled in from the pixels around it. Best on plain or smoothly shaded backgrounds.',
  category: 'Image & Media',
  categoryId: 'image-media',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'file',
      label: 'Upload Image',
      type: 'file',
      accept: IMAGE_ACCEPT,
      required: false,
      help: 'Your picture stays on your device.'
    },
    {
      id: 'regions',
      label: 'Mark What to Remove',
      type: 'region',
      required: false,
      help: 'Drag a box over the watermark. Add up to 8 boxes. Keep each box tight around the mark.'
    },
    {
      id: 'format',
      label: 'Save As',
      type: 'select',
      defaultValue: 'png',
      options: [
        { label: 'PNG (best quality)', value: 'png' },
        { label: 'JPEG (smaller file)', value: 'jpg' }
      ],
      required: true
    }
  ],
  // No example marks a box: the picture is the person's own, so they choose what to remove. (The picker has quick spots.)
  examples: [
    { label: 'Save as PNG', values: { format: 'png' } },
    { label: 'Save as JPEG', values: { format: 'jpg' } }
  ],
  async run(inputs, ctx) {
    const files = pickedImages(inputs, ctx);
    if (files.length === 0) {
      throw new ToolUserError('Add your image', 'Choose the picture that has the watermark.', 'Tap the upload box and select an image.', 'file');
    }
    const regions = normalizeRegions(inputs.regions);
    if (regions.length === 0) {
      throw new ToolUserError('Mark the watermark first', 'Nothing has been marked, so there is nothing to remove.', 'Drag a box over the watermark on your picture, or tap a quick spot such as "Bottom right".', 'regions');
    }
    const picked = files[0];
    const { img, width, height } = await decodeImage(picked.bytes, picked.name);

    const rects = regions.map((r) => {
      const pad = Math.max(2, Math.round(Math.max(width, height) * 0.004)); // catches the soft edge around a mark
      const x = Math.max(0, Math.floor(r.x * width) - pad);
      const y = Math.max(0, Math.floor(r.y * height) - pad);
      return { x, y, w: Math.min(width, Math.ceil((r.x + r.w) * width) + pad) - x, h: Math.min(height, Math.ceil((r.y + r.h) * height) + pad) - y };
    });
    const covered = rects.reduce((s, r) => s + r.w * r.h, 0) / (width * height);
    if (covered > 0.4) {
      throw new ToolUserError('That is too much of the picture', `The boxes cover ${Math.round(covered * 100)}% of the picture. Filling that much would not look real.`, 'Draw smaller boxes tightly around just the watermark.', 'regions');
    }

    const { canvas, c2d } = newCanvas(width, height);
    const asJpeg = inputs.format === 'jpg';
    if (asJpeg) { c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, width, height); }
    c2d.drawImage(img, 0, 0);
    const pixels = c2d.getImageData(0, 0, width, height);
    for (const r of rects) inpaintRect(pixels.data, width, height, r);
    c2d.putImageData(pixels, 0, 0);

    const mime = asJpeg ? 'image/jpeg' : 'image/png';
    const bytes = await canvasToBytes(canvas, mime, 0.95);
    const url = bytesToDataUrl(bytes, mime);
    const filename = `${stem(picked.name)}-cleaned.${asJpeg ? 'jpg' : 'png'}`;

    return {
      title: 'Watermark removed',
      headline: `Filled in ${rects.length} area${rects.length === 1 ? '' : 's'}`,
      badge: 'Cleaned',
      details: [
        { label: 'Areas filled', value: rects.length },
        { label: 'Picture size', value: `${width} × ${height} px` },
        { label: 'Saved as', value: `${filename} (${formatBytes(bytes.length)})` },
        { label: 'Good to know', value: 'The fill is built from the pixels around each box, so it looks best on plain or smoothly shaded backgrounds.' }
      ],
      preview: { type: 'image', dataUrl: url },
      download: { filename, mimeType: mime, content: url },
      files: [{ name: filename, mimeType: mime, dataUrl: url }],
      copyText: `Removed ${rects.length} watermark area${rects.length === 1 ? '' : 's'} from ${picked.name}.`
    };
  }
});
