/** Browser helpers for pictures in the PDF editor: reading a file, shrinking it sensibly, trimming a signature. */

export interface LoadedPicture {
  src: string;
  mime: 'image/png' | 'image/jpeg';
  aspect: number;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be read as a picture.'));
    img.src = src;
  });
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });
}

/**
 * A picture file as something the PDF can hold: a JPEG stays a JPEG (photos), everything else (PNG, WebP, SVG, GIF)
 * becomes a PNG so transparency is kept. Very large pictures are shrunk so the PDF does not balloon.
 */
export async function pictureFromFile(file: File, maxSide = 1600): Promise<LoadedPicture> {
  if (!/^image\//.test(file.type) && !/\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(file.name)) {
    throw new Error('Please choose a picture file (PNG, JPG, WebP or SVG).');
  }
  const img = await loadImage(await readAsDataUrl(file));
  const w0 = img.naturalWidth || img.width || 300;
  const h0 = img.naturalHeight || img.height || 150;
  const k = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * k));
  const h = Math.max(1, Math.round(h0 * k));
  const isJpeg = file.type === 'image/jpeg';
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  if (isJpeg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return { src: canvas.toDataURL(isJpeg ? 'image/jpeg' : 'image/png', 0.92), mime: isJpeg ? 'image/jpeg' : 'image/png', aspect: w / h };
}

/** Crop a canvas to the part that has ink, with a little margin. Null when the canvas is empty. */
export function trimTransparent(source: HTMLCanvasElement, margin = 6): HTMLCanvasElement | null {
  const ctx = source.getContext('2d')!;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width; let minY = height; let maxX = -1; let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const x = Math.max(0, minX - margin);
  const y = Math.max(0, minY - margin);
  const w = Math.min(width, maxX + margin + 1) - x;
  const h = Math.min(height, maxY + margin + 1) - y;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, w, h);
  return out;
}

export function canvasToPicture(canvas: HTMLCanvasElement): LoadedPicture {
  return { src: canvas.toDataURL('image/png'), mime: 'image/png', aspect: canvas.width / canvas.height };
}
