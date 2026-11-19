export interface YouTubeThumbnailResult {
  videoId: string;
  url: string;
  recommendedUrl: string;
  thumbnails: {
    maxres: string;
    standard: string;
    high: string;
    medium: string;
    default: string;
  };
  resolutions: {
    label: string;
    quality: string;
    dimensions: string;
    url: string;
  }[];
}

export function extractYouTubeVideoId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();

  // Bare 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Standard YouTube URLs, short URLs, embeds, shorts
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = trimmed.match(regex);
  return match ? match[1] : null;
}

export function getYouTubeThumbnails(urlOrId: string): YouTubeThumbnailResult {
  const videoId = extractYouTubeVideoId(urlOrId);
  if (!videoId) {
    throw new Error('Invalid YouTube URL or Video ID. Expected format: https://www.youtube.com/watch?v=... or 11-character video ID');
  }

  const base = `https://img.youtube.com/vi/${videoId}`;
  const thumbnails = {
    maxres: `${base}/maxresdefault.jpg`,
    standard: `${base}/sddefault.jpg`,
    high: `${base}/hqdefault.jpg`,
    medium: `${base}/mqdefault.jpg`,
    default: `${base}/default.jpg`
  };

  const resolutions = [
    { label: 'Maximum Resolution (HD)', quality: '1080p / 720p', dimensions: '1280 × 720', url: thumbnails.maxres },
    { label: 'Standard Definition', quality: '480p', dimensions: '640 × 480', url: thumbnails.standard },
    { label: 'High Quality', quality: '360p', dimensions: '480 × 360', url: thumbnails.high },
    { label: 'Medium Quality', quality: '240p', dimensions: '320 × 180', url: thumbnails.medium },
    { label: 'Thumbnail Icon', quality: 'Low', dimensions: '120 × 90', url: thumbnails.default }
  ];

  return {
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    recommendedUrl: thumbnails.maxres,
    thumbnails,
    resolutions
  };
}

export interface ColorPaletteResult {
  hex: string;
  rgb: string;
  hsl: string;
  cmyk: string;
  complementary: string;
  analogous: string[];
  triadic: string[];
  monochromatic: string[];
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let c = hex.replace(/^#/, '');
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  const num = parseInt(c, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360; s /= 100; l /= 100;
  let r: number, g: number, b: number;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function generateColorPalette(hex: string): ColorPaletteResult {
  const cleanHex = hex.startsWith('#') ? hex : `#${hex}`;
  const rgb = hexToRgb(cleanHex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  // CMYK calculation
  const r_ = rgb.r / 255;
  const g_ = rgb.g / 255;
  const b_ = rgb.b / 255;
  const k = 1 - Math.max(r_, g_, b_);
  const c = k === 1 ? 0 : Math.round(((1 - r_ - k) / (1 - k)) * 100);
  const m = k === 1 ? 0 : Math.round(((1 - g_ - k) / (1 - k)) * 100);
  const y = k === 1 ? 0 : Math.round(((1 - b_ - k) / (1 - k)) * 100);

  // Harmony calculations
  const compHsl = { ...hsl, h: (hsl.h + 180) % 360 };
  const compRgb = hslToRgb(compHsl.h, compHsl.s, compHsl.l);

  const analogous = [
    hslToRgb((hsl.h + 30) % 360, hsl.s, hsl.l),
    hslToRgb((hsl.h + 330) % 360, hsl.s, hsl.l)
  ].map(c => rgbToHex(c.r, c.g, c.b));

  const triadic = [
    hslToRgb((hsl.h + 120) % 360, hsl.s, hsl.l),
    hslToRgb((hsl.h + 240) % 360, hsl.s, hsl.l)
  ].map(c => rgbToHex(c.r, c.g, c.b));

  const monochromatic = [
    hslToRgb(hsl.h, hsl.s, Math.max(10, hsl.l - 30)),
    hslToRgb(hsl.h, hsl.s, Math.max(10, hsl.l - 15)),
    hslToRgb(hsl.h, hsl.s, Math.min(90, hsl.l + 15)),
    hslToRgb(hsl.h, hsl.s, Math.min(90, hsl.l + 30))
  ].map(c => rgbToHex(c.r, c.g, c.b));

  return {
    hex: cleanHex.toUpperCase(),
    rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    cmyk: `cmyk(${c}%, ${m}%, ${y}%, ${Math.round(k * 100)}%)`,
    complementary: rgbToHex(compRgb.r, compRgb.g, compRgb.b).toUpperCase(),
    analogous,
    triadic,
    monochromatic
  };
}
