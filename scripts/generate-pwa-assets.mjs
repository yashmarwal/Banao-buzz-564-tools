/**
 * Generate Real PWA Icons and Visual Assets
 * Uses UPNG to encode genuine, crisp, valid PNG files for 192px, 512px, maskable,
 * desktop/mobile screenshots, and Open Graph banner.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);

const UPNG = require(path.resolve(rootDir, 'node_modules/.pnpm/@pdf-lib+upng@1.0.1/node_modules/@pdf-lib/upng/UPNG.js')).default;

function createPixelBuffer(width, height, defaultColor = [11, 15, 25, 255]) {
  const buf = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = defaultColor[0];
    buf[i * 4 + 1] = defaultColor[1];
    buf[i * 4 + 2] = defaultColor[2];
    buf[i * 4 + 3] = defaultColor[3];
  }
  return {
    width,
    height,
    data: buf,
    setPixel(x, y, r, g, b, a = 255) {
      if (x < 0 || x >= width || y < 0 || y >= height) return;
      const idx = (y * width + x) * 4;
      this.data[idx] = r;
      this.data[idx + 1] = g;
      this.data[idx + 2] = b;
      this.data[idx + 3] = a;
    },
    fillRect(x, y, w, h, r, g, b, a = 255) {
      const x0 = Math.max(0, Math.floor(x));
      const y0 = Math.max(0, Math.floor(y));
      const x1 = Math.min(width, Math.floor(x + w));
      const y1 = Math.min(height, Math.floor(y + h));
      for (let cy = y0; cy < y1; cy++) {
        for (let cx = x0; cx < x1; cx++) {
          this.setPixel(cx, cy, r, g, b, a);
        }
      }
    },
    fillRoundedRect(x, y, w, h, radius, r, g, b, a = 255) {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const rad = Math.floor(radius);
      for (let cy = y0; cy < y0 + h; cy++) {
        for (let cx = x0; cx < x0 + w; cx++) {
          // Check corners
          let inCorner = false;
          let distSq = 0;
          if (cx < x0 + rad && cy < y0 + rad) {
            distSq = (cx - (x0 + rad)) ** 2 + (cy - (y0 + rad)) ** 2;
            inCorner = true;
          } else if (cx >= x0 + w - rad && cy < y0 + rad) {
            distSq = (cx - (x0 + w - rad)) ** 2 + (cy - (y0 + rad)) ** 2;
            inCorner = true;
          } else if (cx < x0 + rad && cy >= y0 + h - rad) {
            distSq = (cx - (x0 + rad)) ** 2 + (cy - (y0 + h - rad)) ** 2;
            inCorner = true;
          } else if (cx >= x0 + w - rad && cy >= y0 + h - rad) {
            distSq = (cx - (x0 + w - rad)) ** 2 + (cy - (y0 + h - rad)) ** 2;
            inCorner = true;
          }

          if (inCorner) {
            if (distSq <= rad * rad) {
              this.setPixel(cx, cy, r, g, b, a);
            }
          } else {
            this.setPixel(cx, cy, r, g, b, a);
          }
        }
      }
    },
    toPngBuffer() {
      return Buffer.from(UPNG.encode([this.data.buffer], this.width, this.height, 0));
    }
  };
}

// 1. Draw Banao Buzz Logo Icon (Dark background, rounded card, monogram "BB", orange dot)
function drawAppIcon(size, isMaskable = false) {
  const img = createPixelBuffer(size, size, isMaskable ? [9, 9, 11, 255] : [0, 0, 0, 0]);
  const scale = size / 512;
  const padding = isMaskable ? size * 0.1 : 0;
  const cardSize = size - padding * 2;
  const cardRadius = cardSize * 0.15;

  // Background rounded rect
  img.fillRoundedRect(padding, padding, cardSize, cardSize, cardRadius, 9, 9, 11, 255);

  // Border highlight
  img.fillRoundedRect(padding + 2, padding + 2, cardSize - 4, cardSize - 4, cardRadius - 2, 39, 39, 42, 255);
  img.fillRoundedRect(padding + 4, padding + 4, cardSize - 8, cardSize - 8, cardRadius - 4, 9, 9, 11, 255);

  // Monogram 'B'
  const drawB = (offsetX) => {
    const bx = Math.floor(offsetX);
    const by = Math.floor(padding + cardSize * 0.3);
    const bw = Math.floor(cardSize * 0.28);
    const bh = Math.floor(cardSize * 0.42);
    const stroke = Math.max(2, Math.floor(cardSize * 0.08));

    // Vertical spine
    img.fillRect(bx, by, stroke, bh, 244, 244, 245, 255);
    // Top bar
    img.fillRect(bx, by, bw - stroke, stroke, 244, 244, 245, 255);
    // Mid bar
    img.fillRect(bx, by + Math.floor(bh * 0.45), bw - stroke, stroke, 244, 244, 245, 255);
    // Bottom bar
    img.fillRect(bx, by + bh - stroke, bw - stroke, stroke, 244, 244, 245, 255);
    // Top right vertical
    img.fillRect(bx + bw - stroke, by, stroke, Math.floor(bh * 0.5), 244, 244, 245, 255);
    // Bottom right vertical
    img.fillRect(bx + bw - stroke, by + Math.floor(bh * 0.45), stroke, Math.floor(bh * 0.55), 244, 244, 245, 255);
  };

  const firstBX = padding + cardSize * 0.22;
  drawB(firstBX);

  // Orange accent dot
  const dotSize = Math.floor(cardSize * 0.1);
  const dotX = Math.floor(padding + cardSize * 0.68);
  const dotY = Math.floor(padding + cardSize * 0.62);
  img.fillRoundedRect(dotX, dotY, dotSize, dotSize, Math.floor(dotSize * 0.3), 255, 68, 0, 255);

  return img.toPngBuffer();
}

// 2. Draw Desktop Screenshot (1280x720)
function drawDesktopScreenshot() {
  const w = 1280;
  const h = 720;
  const img = createPixelBuffer(w, h, [248, 250, 252, 255]); // Canvas light

  // Header Bar
  img.fillRect(0, 0, w, 60, 255, 255, 255, 255);
  img.fillRect(0, 59, w, 1, 226, 232, 240, 255);

  // Logo in header
  img.fillRoundedRect(40, 16, 28, 28, 6, 9, 9, 11, 255);
  img.fillRoundedRect(76, 22, 120, 16, 4, 15, 23, 42, 255);

  // Hero Section
  img.fillRoundedRect(160, 90, 960, 130, 16, 255, 255, 255, 255);
  img.fillRect(160, 219, 960, 1, 226, 232, 240, 255);
  img.fillRoundedRect(200, 120, 480, 28, 6, 15, 23, 42, 255);
  img.fillRoundedRect(200, 160, 640, 16, 4, 100, 116, 139, 255);

  // Search Bar
  img.fillRoundedRect(340, 250, 600, 48, 24, 255, 255, 255, 255);
  img.fillRect(340, 297, 600, 1, 203, 213, 225, 255);

  // 6 Category Tabs
  const catWidth = 140;
  for (let i = 0; i < 6; i++) {
    const cx = 170 + i * (catWidth + 20);
    img.fillRoundedRect(cx, 320, catWidth, 36, 18, i === 0 ? 15 : 241, i === 0 ? 98 : 245, i === 0 ? 254 : 249, 255);
  }

  // Tool Grid Cards (3 cols x 2 rows)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const cardX = 170 + c * 320;
      const cardY = 380 + r * 150;
      img.fillRoundedRect(cardX, cardY, 300, 130, 12, 255, 255, 255, 255);
      img.fillRect(cardX, cardY + 129, 300, 1, 226, 232, 240, 255);
      // Tool icon
      img.fillRoundedRect(cardX + 16, cardY + 16, 36, 36, 8, 239, 246, 255, 255);
      // Title
      img.fillRoundedRect(cardX + 64, cardY + 20, 180, 16, 4, 15, 23, 42, 255);
      // Description lines
      img.fillRoundedRect(cardX + 64, cardY + 44, 210, 10, 3, 148, 163, 184, 255);
      img.fillRoundedRect(cardX + 16, cardY + 68, 260, 10, 3, 203, 213, 225, 255);
    }
  }

  return img.toPngBuffer();
}

// 3. Draw Mobile Screenshot (750x1334)
function drawMobileScreenshot() {
  const w = 750;
  const h = 1334;
  const img = createPixelBuffer(w, h, [248, 250, 252, 255]);

  // Mobile Header
  img.fillRect(0, 0, w, 90, 255, 255, 255, 255);
  img.fillRect(0, 89, w, 1, 226, 232, 240, 255);
  img.fillRoundedRect(30, 25, 40, 40, 8, 9, 9, 11, 255);
  img.fillRoundedRect(85, 34, 160, 22, 4, 15, 23, 42, 255);

  // Search
  img.fillRoundedRect(30, 110, w - 60, 56, 14, 255, 255, 255, 255);

  // Category Pills
  for (let i = 0; i < 4; i++) {
    img.fillRoundedRect(30 + i * 170, 186, 150, 44, 22, i === 0 ? 15 : 241, i === 0 ? 98 : 245, i === 0 ? 254 : 249, 255);
  }

  // Tool List Cards (Single Column)
  for (let i = 0; i < 6; i++) {
    const cardY = 250 + i * 160;
    img.fillRoundedRect(30, cardY, w - 60, 140, 16, 255, 255, 255, 255);
    img.fillRect(30, cardY + 139, w - 60, 1, 226, 232, 240, 255);
    img.fillRoundedRect(50, cardY + 24, 48, 48, 12, 239, 246, 255, 255);
    img.fillRoundedRect(115, cardY + 28, 380, 22, 4, 15, 23, 42, 255);
    img.fillRoundedRect(115, cardY + 60, 480, 14, 3, 148, 163, 184, 255);
    img.fillRoundedRect(50, cardY + 95, 540, 12, 3, 226, 232, 240, 255);
  }

  // Bottom Navigation Bar
  img.fillRect(0, h - 90, w, 90, 255, 255, 255, 255);
  img.fillRect(0, h - 91, w, 1, 226, 232, 240, 255);

  return img.toPngBuffer();
}

// 4. Draw Open Graph Banner (1200x630)
function drawOgImage() {
  const w = 1200;
  const h = 630;
  const img = createPixelBuffer(w, h, [11, 15, 25, 255]); // Dark canvas

  // Subtle grid lines
  for (let x = 60; x < w; x += 120) {
    for (let y = 0; y < h; y += 4) {
      img.setPixel(x, y, 30, 41, 59, 100);
    }
  }

  // Glowing logo box
  img.fillRoundedRect(100, 120, 110, 110, 24, 9, 9, 11, 255);
  img.fillRoundedRect(102, 122, 106, 106, 22, 39, 39, 42, 255);
  img.fillRoundedRect(106, 126, 98, 98, 18, 9, 9, 11, 255);
  // Monogram BB in OG image
  img.fillRect(130, 150, 14, 50, 244, 244, 245, 255);
  img.fillRect(130, 150, 34, 12, 244, 244, 245, 255);
  img.fillRect(130, 170, 34, 10, 244, 244, 245, 255);
  img.fillRect(130, 188, 34, 12, 244, 244, 245, 255);
  img.fillRect(156, 150, 12, 24, 244, 244, 245, 255);
  img.fillRect(156, 172, 12, 28, 244, 244, 245, 255);
  // Orange dot
  img.fillRoundedRect(175, 188, 16, 16, 4, 255, 68, 0, 255);

  // Badge: 100% Free & Private PWA
  img.fillRoundedRect(240, 150, 280, 36, 18, 30, 58, 138, 255);
  img.fillRoundedRect(255, 162, 250, 12, 3, 147, 197, 253, 255);

  // Headline blocks
  img.fillRoundedRect(100, 270, 750, 48, 8, 255, 255, 255, 255);
  img.fillRoundedRect(100, 335, 620, 48, 8, 255, 68, 0, 255);

  // Subtitle blocks
  img.fillRoundedRect(100, 420, 850, 20, 4, 148, 163, 184, 255);
  img.fillRoundedRect(100, 455, 720, 20, 4, 100, 116, 139, 255);

  // Feature pills (Offline, Zero-Upload, Open Source)
  const features = [
    { x: 100, w: 200 },
    { x: 320, w: 220 },
    { x: 560, w: 210 }
  ];
  for (const f of features) {
    img.fillRoundedRect(f.x, 520, f.w, 40, 20, 30, 41, 59, 255);
    img.fillRoundedRect(f.x + 20, 532, f.w - 40, 16, 4, 226, 232, 240, 255);
  }

  return img.toPngBuffer();
}

// 5. Generate Monochrome SVG Icon
function generateMonochromeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#000000" rx="64"/>
  <rect x="32" y="32" width="448" height="448" fill="none" stroke="#ffffff" stroke-width="8" rx="48"/>
  <path d="M140 160h140c44 0 80 20 80 56 0 24-16 44-40 52 32 8 52 32 52 60 0 40-40 64-88 64H140V160zm56 48v44h76c18 0 32-8 32-22s-14-22-32-22h-76zm0 84v52h84c22 0 36-10 36-26s-14-26-36-26h-84z" fill="#ffffff"/>
  <circle cx="378" cy="358" r="24" fill="#ffffff"/>
</svg>`;
}

export function generateAllAssets() {
  const publicDir = path.resolve(rootDir, 'apps/web/public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  console.log('[PWA Assets] Generating real 192x192 icons...');
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), drawAppIcon(192, false));
  fs.writeFileSync(path.join(publicDir, 'icon-192-maskable.png'), drawAppIcon(192, true));

  console.log('[PWA Assets] Generating real 512x512 icons...');
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), drawAppIcon(512, false));
  fs.writeFileSync(path.join(publicDir, 'icon-512-maskable.png'), drawAppIcon(512, true));

  console.log('[PWA Assets] Generating monochrome SVG icon...');
  fs.writeFileSync(path.join(publicDir, 'icon-monochrome.svg'), generateMonochromeSvg(), 'utf8');

  console.log('[PWA Assets] Generating desktop screenshot (1280x720)...');
  fs.writeFileSync(path.join(publicDir, 'screenshot-desktop.png'), drawDesktopScreenshot());

  console.log('[PWA Assets] Generating mobile screenshot (750x1334)...');
  fs.writeFileSync(path.join(publicDir, 'screenshot-mobile.png'), drawMobileScreenshot());

  console.log('[PWA Assets] Generating Open Graph banner (1200x630)...');
  fs.writeFileSync(path.join(publicDir, 'og-image.png'), drawOgImage());

  console.log('[PWA Assets] All real PWA assets generated successfully.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateAllAssets();
}
