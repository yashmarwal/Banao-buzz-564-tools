/**
 * Takes the install-screen pictures the web app manifest declares (public/screenshot-desktop.png at 1280x720 and
 * public/screenshot-mobile.png at 750x1334), from a running copy of the site. Run it against a production build:
 *
 *   node scripts/make-app-screenshots.mjs http://localhost:3555
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const out = path.join(root, 'apps/web/public');

const shots = [
  { file: 'screenshot-desktop.png', viewport: { width: 1280, height: 720 }, scale: 1, want: [1280, 720] },
  { file: 'screenshot-mobile.png', viewport: { width: 375, height: 667 }, scale: 2, want: [750, 1334], tall: true },
];

const browser = await chromium.launch();
try {
  for (const s of shots) {
    const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: s.scale, reducedMotion: 'reduce', colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    // a phone picture of the full screen height, a desktop picture of the first screen only
    const buf = await page.screenshot({ type: 'png', fullPage: false });
    fs.writeFileSync(path.join(out, s.file), buf);
    const got = [s.viewport.width * s.scale, s.viewport.height * s.scale];
    console.log(`wrote ${s.file} ${got.join('x')} (${buf.length} bytes)`, got.join() === s.want.join() ? 'OK' : `expected ${s.want.join('x')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
