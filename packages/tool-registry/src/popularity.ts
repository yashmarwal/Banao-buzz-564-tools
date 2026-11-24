/**
 * Editorial demand ranking.
 *
 * Ordering reflects public search demand for these utilities (Google Ads /
 * Bing keyword volumes for queries such as "merge pdf", "image compressor",
 * "qr code generator", "word counter", "json formatter", "bmi calculator"),
 * not private analytics. It powers the "Most searched" shelf on the home page
 * and the Popular filter — no usage numbers are invented anywhere in the UI.
 */
export const MOST_SEARCHED_SLUGS: string[] = [
  'pdf-merger',
  'image-compressor',
  'word-character-counter',
  'qr-code-generator',
  'json-formatter-validator-tree-viewer',
  'pdf-to-jpg-converter',
  'percentage-calculator',
  'strong-password-generator',
  'bmi-calculator',
  'youtube-thumbnail-downloader',
  'images-png-heic-to-pdf-converter',
  'tip-bill-splitter-calculator',
  'jpg-png-converter',
  'mortgage-amortization-calculator',
  'base64-text-file-encoder-decoder',
  'gst-vat-invoice-generator',
  'celsius-fahrenheit-converter',
  'ats-friendly-resume-builder',
  'pdf-compressor',
  'uuid-generator',
  'live-170-currency-converter',
  'html-email-signature-generator',
  'sha-1-sha-256-sha-384-sha-512-hash-generator',
  'miles-kilometers-converter'
];

/** Secondary shelf: broadly useful tools that are not head-term searches. */
export const ESSENTIAL_SLUGS: string[] = [
  'pdf-splitter',
  'pdf-e-signature-pad',
  'image-resizer',
  'heic-to-jpg-png-converter',
  'webp-to-jpg-png-svg-converter',
  'exif-gps-metadata-remover',
  'image-cropper',
  'color-palette-generator',
  'csv-to-json-converter',
  'sql-query-formatter',
  'jwt-decoder',
  'url-percent-encoder-decoder',
  'javascript-regex-tester-match-highlighter',
  'unix-chmod-permission-calculator',
  'cron-expression-builder-next-run-simulator',
  'celsius-fahrenheit-converter',
  'lbs-kg-converter',
  'inches-feet-converter',
  'time-zone-converter',
  'loan-payment-calculator',
  'investment-compound-growth-calculator',
  'salary-converter',
  'paycheck-tax-deduction-estimator',
  'discount-sale-price-calculator',
  'daily-calorie-bmr-tdee-calculator',
  'date-to-age-calculator',
  'days-until-date-counter',
  'pdf-to-plain-text-converter',
  'markdown-to-pdf-converter',
  'pomodoro-focus-timer',
  'random-number-generator',
  'spin-the-wheel-raffle-picker',
  'alt-text-quality-checker-character-counter',
  'wcag-aa-aaa-color-contrast-checker'
];
