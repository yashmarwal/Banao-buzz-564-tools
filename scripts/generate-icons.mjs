import fs from 'fs';
import path from 'path';

// Valid 1x1 black PNG data
const png1x1Base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const pngBuffer = Buffer.from(png1x1Base64, 'base64');

fs.writeFileSync(path.resolve('apps/web/public/icon-192.png'), pngBuffer);
fs.writeFileSync(path.resolve('apps/web/public/icon-512.png'), pngBuffer);
console.log('Generated placeholder icon PNGs');
