import { CloudError } from './errors';
import { fitWithin, IMAGE_MAX_SIDE, IMAGE_TARGET_CHARS } from './image-fit';

const TYPES = /^image\/(png|jpe?g|webp|gif|bmp|avif)$/;

function load(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new CloudError('invalid', 'image')); };
    img.src = url;
  });
}

/**
 * Turns a chosen picture into a small data URL the database accepts: at most 1000 px on the longest side and under the
 * size limit, as WebP (or JPEG where the browser cannot write WebP). Done here, so the original never leaves the device.
 * Throws a CloudError('invalid', 'image') when it is not a picture or cannot be made small enough.
 */
export async function shrinkImage(file: File): Promise<string> {
  if (!TYPES.test(file.type) || file.size > 25_000_000) throw new CloudError('invalid', 'image');
  const img = await load(file);
  let side = IMAGE_MAX_SIDE;
  for (let attempt = 0; attempt < 4; attempt++, side = Math.round(side * 0.75)) {
    const { width, height } = fitWithin(img.naturalWidth || img.width, img.naturalHeight || img.height, side);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new CloudError('invalid', 'image');
    ctx.drawImage(img, 0, 0, width, height);
    for (const [type, qualities] of [['image/webp', [0.85, 0.75, 0.62, 0.5]], ['image/jpeg', [0.8, 0.65, 0.5]]] as const) {
      for (const quality of qualities) {
        if (type === 'image/jpeg') { // JPEG has no transparency: put the picture on white
          const flat = document.createElement('canvas');
          flat.width = width; flat.height = height;
          const f = flat.getContext('2d')!;
          f.fillStyle = '#ffffff'; f.fillRect(0, 0, width, height); f.drawImage(canvas, 0, 0);
          const url = flat.toDataURL(type, quality);
          if (url.length <= IMAGE_TARGET_CHARS) return url;
          continue;
        }
        const url = canvas.toDataURL(type, quality);
        if (!url.startsWith(`data:${type}`)) break; // this browser cannot write WebP: go on to JPEG
        if (url.length <= IMAGE_TARGET_CHARS) return url;
      }
    }
  }
  throw new CloudError('invalid', 'image');
}
