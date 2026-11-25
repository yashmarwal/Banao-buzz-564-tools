/** Size to scale a picture to so that its longest side is at most `max`, keeping its shape. Never makes it bigger. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Longest side of the stored picture, and the largest data URL the database accepts (cloud.limits landing_image_chars). */
export const IMAGE_MAX_SIDE = 1000;
export const IMAGE_MAX_CHARS = 200_000;
/** Aim a little under the limit so a re-encode never lands on the wrong side of it. */
export const IMAGE_TARGET_CHARS = 180_000;
