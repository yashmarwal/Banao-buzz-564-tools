import fs from 'fs';

function parseCSV(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i+1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && text[i+1] === '\n') i++;
      row.push(current.trim());
      if (row.length > 1) rows.push(row);
      row = [];
      current = '';
    } else {
      current += char;
    }
  }
  if (row.length > 1) rows.push(row);
  return rows;
}

const content = fs.readFileSync('docs/banao-buzz-564-LAUNCH-SET.csv', 'utf8');
const rows = parseCSV(content);
const data = rows.slice(1);

const slugsToCheck = [
  'pdf-compressor',
  'pdf-page-reorder-duplicate',
  'pdf-add-image-logo-watermark',
  'pdf-e-signature-pad',
  'pdf-highlighter-underline-strikethrough',
  'pdf-true-text-redactor',
  'pdf-image-extractor',
  'pdf-to-powerpoint-converter',
  'pdf-to-markdown-converter',
  'pdf-to-plain-text-converter',
  'pdf-to-jpg-converter',
  'pdf-to-png-converter',
  'images-png-heic-to-pdf-converter',
  'markdown-to-pdf-converter',
  'email-to-pdf-converter',
  'searchable-ocr-pdf-generator',
  'image-cropper',
  'image-flipper-rotator',
  'image-color-picker',
  'jpg-png-converter',
  'webp-to-jpg-png-svg-converter',
  'avif-to-jpg-png-converter',
  'heic-to-jpg-png-converter',
  'png-svg-converter',
  'bulk-image-format-converter',
  'gif-maker-from-images',
  'image-watermark-eraser',
  'gps-photo-stamper',
  'tesseract-image-to-text-ocr',
  'linkedin-profile-frame-editor',
  'braille-morse-leetspeak-wingdings-translators',
  'binary-text-translator',
  'quick-text-formatter',
  'text-replacement-tool',
  'zip-archive-extractor',
  'youtube-thumbnail-downloader',
  'ascii-art-glitch-vaporwave-text-generator',
  'ats-friendly-resume-builder',
  'email-subject-line-inbox-previewer',
  'tweet-x-post-previewer',
  'tweet-x-post-mockup-png-generator',
  'open-graph-meta-tag-checker',
  'css-mesh-gradient-generator-png-exporter',
  'vintage-typewriter-simulator-with-sound',
  'browser-tab-audio-recorder'
];

data.filter(r => slugsToCheck.includes(r[2])).forEach(r => {
  console.log(`\n=== [${r[0]}] ${r[1]} (${r[2]}) ===`);
  console.log(`Target: ${r[5]}`);
  console.log(`Known Bug: ${r[4]}`);
  console.log(`What Real Means: ${r[6]}`);
});
