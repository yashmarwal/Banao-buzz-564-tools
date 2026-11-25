/**
 * Draws every picture of the logo that is not an SVG (phone icons, favicon, share picture) from the SVG masters in
 * apps/web/public/brand. Run `node scripts/make-brand-assets.mjs` after changing a master.
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'apps/web/public');
const brand = path.join(pub, 'brand');
const read = (name) => fs.readFileSync(path.join(brand, name), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage();

/** An SVG drawn at an exact square size, with a see-through background. */
async function svgToPng(svg, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent"><img width="${size}" height="${size}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body>`);
  await page.waitForFunction(() => document.images[0].complete);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

const write = (rel, buf) => { fs.writeFileSync(path.join(pub, rel), buf); console.log('wrote', rel, buf.length, 'bytes'); };

// Phone and install icons. "any" keeps the rounded tile; "maskable" and Apple's are full squares the phone rounds itself.
const small = read('mark-small.svg');
const app = read('app-icon.svg');
for (const size of [192, 512]) {
  write(`icon-${size}.png`, await svgToPng(small, size));
  write(`icon-${size}-maskable.png`, await svgToPng(app, size));
}
write('apple-touch-icon.png', await svgToPng(app, 180));

// favicon.ico: 16, 32 and 48 px pictures packed in the ICO container (PNG inside).
const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) pngs.push(await svgToPng(small, s));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(s, at); header.writeUInt8(s, at + 1); header.writeUInt8(0, at + 2); header.writeUInt8(0, at + 3);
  header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(pngs[i].length, at + 8); header.writeUInt32LE(offset, at + 12);
  offset += pngs[i].length;
});
write('favicon.ico', Buffer.concat([header, ...pngs]));

// The picture that shows when a link is shared: the mark, the name, and what it is.
const fonts = pathToFileURL(path.join(pub, 'fonts')).href;
const mark = `data:image/svg+xml;base64,${Buffer.from(read('mark.svg')).toString('base64')}`;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Baloo 2';font-weight:800;src:url('${fonts}/baloo-2-800.woff2')}
@font-face{font-family:'Nunito';font-weight:800;src:url('${fonts}/nunito-800.woff2')}
@font-face{font-family:'Nunito';font-weight:600;src:url('${fonts}/nunito-600.woff2')}
html,body{margin:0;width:1200px;height:630px}
body{background:#FFF6E8;background-image:radial-gradient(#E7D3B0 2.5px,transparent 2.5px);background-size:34px 34px;display:flex;align-items:center;gap:44px;padding:0 70px;box-sizing:border-box;color:#171326;font-family:'Nunito'}
.mark{width:300px;height:300px;flex:none}
h1{font:800 118px/1 'Baloo 2';margin:0;letter-spacing:-2px;white-space:nowrap}
h1 span{color:#5B3DF5}
.tag{font:800 50px/1.1 'Nunito';margin:14px 0 0}
.sub{font:600 28px/1.35 'Nunito';margin:16px 0 0;color:#4B4363}
.pill{display:inline-block;margin-top:26px;padding:8px 24px;border:4px solid #171326;border-radius:999px;background:#38D6A4;font:800 28px 'Nunito';box-shadow:6px 6px 0 #171326}
</style><img class="mark" src="${mark}"><div><h1>Banao <span>Buzz</span></h1><p class="tag">Tools, minus the upload.</p><p class="sub">164 free tools for PDFs, images, numbers and text. They run in your browser, so nothing is uploaded.</p><span class="pill">Free · No watermark · Private</span></div>`;
const tmp = path.join(os.tmpdir(), 'banao-og.html');
fs.writeFileSync(tmp, html);
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto(pathToFileURL(tmp).href);
await page.evaluate(() => document.fonts.ready);
write('og-image.png', await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }));

await browser.close();
