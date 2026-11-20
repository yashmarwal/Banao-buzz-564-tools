import fs from 'fs';
import path from 'path';

const failingSlugs = [
  'pdf-splitter',
  'pdf-compressor',
  'pdf-direct-text-editor',
  'pdf-highlighter-underline-strikethrough',
  'pdf-page-reorder-duplicate',
  'pdf-image-extractor',
  'pdf-to-word-converter',
  'pdf-to-excel-table-extractor',
  'pdf-to-powerpoint-converter',
  'pdf-to-plain-text-converter',
  'pdf-to-jpg-converter',
  'pdf-to-png-converter',
  'word-to-pdf-converter',
  'powerpoint-to-pdf-converter',
  'images-png-heic-to-pdf-converter',
  'epub-mobi-to-pdf-converter',
  'odf-to-pdf-converter',
  'email-to-pdf-converter',
  'url-webpage-to-pdf-converter',
  'searchable-ocr-pdf-generator',
  'billable-time-tracker-timesheet-csv-pdf-exporter',
  'shipping-label-packing-slip-pdf-generator',
  'creator-media-kit-one-page-pdf-builder',
  'crossword-word-search-printable-pdf-maker'
];

const targetFile = path.resolve('packages/tool-registry/src/tools-data.ts');
let toolsData = fs.readFileSync(targetFile, 'utf-8');

let count = 0;
for (const slug of failingSlugs) {
  const targetPattern = `"slug": "${slug}",\n    "status": "ready"`;
  const replacement = `"slug": "${slug}",\n    "status": "hidden"`;
  if (toolsData.includes(targetPattern)) {
    toolsData = toolsData.replace(targetPattern, replacement);
    count++;
  }
}

fs.writeFileSync(targetFile, toolsData, 'utf-8');
console.log(`Successfully hidden ${count} unimplemented tools in tools-data.ts.`);
