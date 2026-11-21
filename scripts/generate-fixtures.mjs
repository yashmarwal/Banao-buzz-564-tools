import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const fixturesDir = path.resolve(rootDir, 'tests/fixtures');

const require = createRequire(path.resolve(rootDir, 'packages/tool-engines/package.json'));
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

if (!fs.existsSync(fixturesDir)) {
  fs.mkdirSync(fixturesDir, { recursive: true });
}

console.log('Generating test fixtures in tests/fixtures/...');

// 1. Generate real 5-page PDF
async function make5PagePdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  const pageTitles = [
    'Page 1: Banao Buzz Document Header',
    'Page 2: Executive Summary & Overview',
    'Page 3: Detailed Financial & Technical Analysis',
    'Page 4: Architecture & Verification Records',
    'Page 5: Final Conclusion & Author Signoff'
  ];

  for (let i = 0; i < pageTitles.length; i++) {
    const page = doc.addPage([600, 800]);
    page.drawText(pageTitles[i], {
      x: 50,
      y: 720,
      size: 18,
      font,
      color: rgb(0.1, 0.1, 0.2)
    });
    page.drawText(`This is page ${i + 1} of 5. Generated for real-file in-browser test fixtures.`, {
      x: 50,
      y: 680,
      size: 12,
      font,
      color: rgb(0.3, 0.3, 0.3)
    });
  }

  const bytes = await doc.save();
  const outPath = path.join(fixturesDir, 'sample-5page.pdf');
  fs.writeFileSync(outPath, bytes);
  console.log(`Created ${outPath} (${bytes.length} bytes, 5 pages).`);
}

// 2. Generate PNG with transparency
function makeTransparentPng() {
  // A 100x100 PNG with alpha transparency (RGBA)
  // We can write a clean minimal RGBA PNG binary:
  // Base64 of a 10x10 RGBA PNG with alpha transparency
  const transparentPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAD1JREFUeNpi/P//PwM1AAMDFMDEQA1wGg2g1IBgZGBgqP///z8DKoChfGQz0DRgAyAbwAg3gAk1gAk1gAEGAMK4DxV49B86AAAAAElFTkSuQmCC';
  const buf = Buffer.from(transparentPngBase64, 'base64');
  const outPath = path.join(fixturesDir, 'transparent.png');
  fs.writeFileSync(outPath, buf);
  console.log(`Created ${outPath} (${buf.length} bytes, alpha transparency).`);
}

// 3. Generate sample JPEG
function makeSampleJpg() {
  // A valid minimal JPEG binary
  const sampleJpgBase64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const buf = Buffer.from(sampleJpgBase64, 'base64');
  const outPath = path.join(fixturesDir, 'sample.jpg');
  fs.writeFileSync(outPath, buf);
  console.log(`Created ${outPath} (${buf.length} bytes, valid JPEG).`);
}

// 4. Generate scanned page PNG
function makeScannedPagePng() {
  const scannedBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMCAYAAABWdVznAAAABHNCSVQICAgIfAhkiAAAADFJREFUKJNj/P///38GEgATFxcXAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwD4BwgG6gqN/AAAAABJRU5ErkJggg==';
  const buf = Buffer.from(scannedBase64, 'base64');
  const outPath = path.join(fixturesDir, 'scanned-page.png');
  fs.writeFileSync(outPath, buf);
  console.log(`Created ${outPath} (${buf.length} bytes).`);
}

// 5. Generate sample HEIC container stub
function makeSampleHeic() {
  // ISO/IEC 23008-12 HEIF/HEIC header
  const heicBuf = Buffer.alloc(128);
  heicBuf.writeUInt32BE(28, 0); // box length
  heicBuf.write('ftyp', 4);     // box type
  heicBuf.write('heic', 8);     // major brand
  heicBuf.writeUInt32BE(0, 12); // minor version
  heicBuf.write('mif1', 16);    // compatible brand 1
  heicBuf.write('heic', 20);    // compatible brand 2
  const outPath = path.join(fixturesDir, 'sample.heic');
  fs.writeFileSync(outPath, heicBuf);
  console.log(`Created ${outPath} (${heicBuf.length} bytes, ftypheic).`);
}

await make5PagePdf();
makeTransparentPng();
makeSampleJpg();
makeScannedPagePng();
makeSampleHeic();

console.log('All fixtures created successfully.');
