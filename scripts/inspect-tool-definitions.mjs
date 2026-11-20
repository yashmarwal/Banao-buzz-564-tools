import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');

const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const {
  getToolDefinition,
  runToolEngine
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));

jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const testSlugs = [
  'percentage-calculator',
  'investment-compound-growth-calculator',
  'retirement-savings-projector',
  'salary-converter',
  'paycheck-tax-deduction-estimator',
  'profit-margin-markup-calculator',
  'bmi-calculator',
  'word-character-counter',
  'csv-to-json-converter',
  'json-formatter-validator-tree-viewer',
  'javascript-regex-tester-match-highlighter',
  'url-percent-encoder-decoder',
  'uuid-generator',
  'strong-password-generator',
  'jwt-decoder',
  'sql-query-formatter',
  'color-code-converter',
  'roman-numerals-numbers-to-words-converters',
  'date-to-age-calculator',
  'gst-vat-invoice-generator',
  'payment-receipt-generator-with-paid-stamp',
  'pay-stub-generator',
  'html-email-signature-generator',
  'countdown-timer-with-alarm-presets',
  'pomodoro-focus-timer',
  'color-palette-generator',
  'css-linear-radial-conic-gradient-generator',
  'lorem-ipsum-generator',
  '2048-offline-puzzle-game',
  'pdf-compressor',
  'pdf-page-reorder-duplicate',
  'pdf-add-image-logo-watermark',
  'pdf-e-signature-pad',
  'pdf-highlighter-underline-strikethrough',
  'pdf-true-text-redactor',
  'markdown-to-pdf-converter',
  'email-to-pdf-converter',
  'pdf-to-plain-text-converter',
  'pdf-to-markdown-converter',
  'image-cropper',
  'image-flipper-rotator',
  'image-color-picker',
  'jpg-png-converter',
  'webp-to-jpg-png-svg-converter',
  'gps-photo-stamper',
  'linkedin-profile-frame-editor',
  'braille-morse-leetspeak-wingdings-translators',
  'binary-text-translator',
  'quick-text-formatter',
  'text-replacement-tool',
  'ascii-art-glitch-vaporwave-text-generator',
  'youtube-thumbnail-downloader',
  'ats-friendly-resume-builder',
  'email-subject-line-inbox-previewer',
  'tweet-x-post-previewer',
  'tweet-x-post-mockup-png-generator',
  'open-graph-meta-tag-checker'
];

for (const slug of testSlugs) {
  const def = getToolDefinition(slug);
  if (!def) {
    console.log(`❌ Missing definition for: ${slug}`);
  } else {
    const inputIds = (def.inputs || []).map(i => i.id).join(', ');
    console.log(`✅ ${slug} -> inputs: [${inputIds}]`);
  }
}
