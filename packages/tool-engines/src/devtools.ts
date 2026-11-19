export interface JWTDecodeResult {
  header: Record<string, any>;
  payload: Record<string, any>;
  signature: string;
  isExpired: boolean;
  issuedAt?: string;
  expiresAt?: string;
  algorithm?: string;
  tokenType?: string;
}

export function base64UrlDecode(str: string): string {
  let output = str.replace(/-/g, '+').replace(/_/g, '/');
  switch (output.length % 4) {
    case 0: break;
    case 2: output += '=='; break;
    case 3: output += '='; break;
    default: throw new Error('Illegal base64url string!');
  }
  return decodeURIComponent(escape(atob(output)));
}

export function decodeJWT(token: string): JWTDecodeResult {
  const clean = token.trim().replace(/^Bearer\s+/i, '');
  const parts = clean.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format. A valid JWT must consist of three dot-separated parts (header.payload.signature).');
  }

  let header: any = {};
  let payload: any = {};
  try {
    header = JSON.parse(base64UrlDecode(parts[0]));
  } catch (err: any) {
    throw new Error(`Failed to decode JWT header: ${err.message}`);
  }

  try {
    payload = JSON.parse(base64UrlDecode(parts[1]));
  } catch (err: any) {
    throw new Error(`Failed to decode JWT payload: ${err.message}`);
  }

  const now = Math.floor(Date.now() / 1000);
  const isExpired = payload.exp ? payload.exp < now : false;

  return {
    header,
    payload,
    signature: parts[2] ? `${parts[2].slice(0, 16)}...` : 'None',
    isExpired,
    issuedAt: payload.iat ? new Date(payload.iat * 1000).toISOString() : undefined,
    expiresAt: payload.exp ? new Date(payload.exp * 1000).toISOString() : undefined,
    algorithm: header.alg || 'HS256',
    tokenType: header.typ || 'JWT'
  };
}

export interface ContrastResult {
  ratio: number;
  ratioString: string;
  normalTextAA: boolean;
  normalTextAAA: boolean;
  largeTextAA: boolean;
  largeTextAAA: boolean;
  uiComponentAA: boolean;
  rating: 'AAA' | 'AA' | 'Fail';
}

function getLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  let c = hex.replace(/^#/, '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function checkColorContrast(fgHex: string, bgHex: string): ContrastResult {
  const fg = parseHex(fgHex);
  const bg = parseHex(bgHex);
  const l1 = getLuminance(fg.r, fg.g, fg.b);
  const l2 = getLuminance(bg.r, bg.g, bg.b);

  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  const ratio = (brightest + 0.05) / (darkest + 0.05);
  const roundedRatio = Math.round(ratio * 100) / 100;

  const normalTextAA = roundedRatio >= 4.5;
  const normalTextAAA = roundedRatio >= 7.0;
  const largeTextAA = roundedRatio >= 3.0;
  const largeTextAAA = roundedRatio >= 4.5;
  const uiComponentAA = roundedRatio >= 3.0;

  const rating = normalTextAAA ? 'AAA' : normalTextAA ? 'AA' : 'Fail';

  return {
    ratio: roundedRatio,
    ratioString: `${roundedRatio}:1`,
    normalTextAA,
    normalTextAAA,
    largeTextAA,
    largeTextAAA,
    uiComponentAA,
    rating
  };
}

export interface AspectRatioResult {
  width: number;
  height: number;
  gcd: number;
  ratioString: string;
  decimal: number;
  commonName: string;
}

function findGCD(a: number, b: number): number {
  return b === 0 ? a : findGCD(b, a % b);
}

export function calculateAspectRatio(w: number, h: number): AspectRatioResult {
  const width = Math.max(1, Math.round(w || 1920));
  const height = Math.max(1, Math.round(h || 1080));
  const gcd = findGCD(width, height);
  const rW = width / gcd;
  const rH = height / gcd;

  const decimal = Math.round((width / height) * 1000) / 1000;
  let commonName = `${rW}:${rH}`;
  if (rW === 16 && rH === 9) commonName = '16:9 (Standard Widescreen HD/4K)';
  else if (rW === 4 && rH === 3) commonName = '4:3 (Classic Television / Standard)';
  else if (rW === 1 && rH === 1) commonName = '1:1 (Square)';
  else if (rW === 21 && rH === 9) commonName = '21:9 (Ultrawide Cinematic)';
  else if (rW === 9 && rH === 16) commonName = '9:16 (Vertical Video / Shorts / Reels)';

  return {
    width,
    height,
    gcd,
    ratioString: `${rW}:${rH}`,
    decimal,
    commonName
  };
}
