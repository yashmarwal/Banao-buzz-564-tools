import { ToolItem } from '@banao/shared-types';
import { ALL_TOOLS } from './tools-data';
import { getUserCategoryForTool, UserCategoryId } from './categories';

const READY_POOL = ALL_TOOLS.filter(t => t.status !== 'hidden');

// Common user search synonyms mapping everyday requests to canonical tool slugs
export const SYNONYM_MAP: Record<string, string[]> = {
  "2048": ['2048-offline-puzzle-game'],
  "emi": ['mortgage-amortization-calculator', 'loan-payment-calculator'],
  "loan": ['loan-payment-calculator', 'mortgage-amortization-calculator'],
  "home loan": ['mortgage-amortization-calculator'],
  "car loan": ['loan-payment-calculator'],
  "interest": ['investment-compound-growth-calculator', 'mortgage-amortization-calculator'],
  "compound": ['investment-compound-growth-calculator'],
  "sip": ['investment-compound-growth-calculator'],
  "retirement": ['retirement-savings-projector'],
  "salary": ['salary-converter', 'paycheck-tax-deduction-estimator'],
  "hourly": ['salary-converter'],
  "paycheck": ['paycheck-tax-deduction-estimator'],
  "tax": ['paycheck-tax-deduction-estimator', 'sales-tax-reverse-tax-calculator', 'gst-vat-invoice-generator'],
  "vat": ['gst-vat-invoice-generator', 'gst-vat-inclusive-exclusive-bulk-calculator'],
  "gst": ['gst-vat-invoice-generator', 'gst-vat-inclusive-exclusive-bulk-calculator'],
  "tip": ['tip-bill-splitter-calculator'],
  "discount": ['discount-sale-price-calculator'],
  "sale": ['discount-sale-price-calculator'],
  "split": ['tip-bill-splitter-calculator', 'pdf-splitter'],
  "bmi": ['bmi-calculator'],
  "weight": ['bmi-calculator', 'lbs-kg-converter'],
  "calorie": ['daily-calorie-bmr-tdee-calculator'],
  "bmr": ['daily-calorie-bmr-tdee-calculator'],
  "tdee": ['daily-calorie-bmr-tdee-calculator'],
  "percentage": ['percentage-calculator'],
  "percent": ['percentage-calculator'],
  "fraction": ['fraction-simplifier-arithmetic-calculator'],
  "ratio": ['percentage-calculator'],
  "gpa": ['gpa-calculator'],
  "age": ['date-to-age-calculator'],
  "days until": ['days-until-date-counter'],
  "countdown": ['days-until-date-counter', 'countdown-timer-with-alarm-presets'],
  "profit": ['profit-margin-markup-calculator'],
  "margin": ['profit-margin-markup-calculator'],
  "markup": ['profit-margin-markup-calculator'],
  "roi": ['roi-calculator'],
  "commission": ['commission-calculator'],
  "break even": ['break-even-point-unit-economics-calculator'],
  "emergency fund": ['emergency-fund-runway-calculator'],
  "subscription": ['subscription-recurring-cost-auditor'],
  "freelance": ['freelance-hourly-rate-calculator', 'freelance-project-quote-proposal-pdf-builder'],
  "1rm": ['1-rep-max-training-percentage-table'],
  "heart rate": ['heart-rate-zone-calculator'],
  "pace": ['running-cycling-pace-split-vo2max-estimator'],
  "merge": ['pdf-merger'],
  "merge pdf": ['pdf-merger'],
  "combine pdf": ['pdf-merger'],
  "join pdf": ['pdf-merger'],
  "split pdf": ['pdf-splitter'],
  "compress pdf": ['pdf-compressor'],
  "reduce pdf": ['pdf-compressor'],
  "shrink pdf": ['pdf-compressor'],
  "sign pdf": ['pdf-editor'],
  "edit pdf": ['pdf-editor'],
  "pdf editor": ['pdf-editor'],
  "annotate": ['pdf-editor'],
  "sign": ['pdf-editor'],
  "signature": ['pdf-editor', 'html-email-signature-generator'],
  "watermark": ['pdf-editor', 'image-watermark-eraser'],
  "logo": ['pdf-editor'],
  "redact": ['pdf-editor'],
  "black out": ['pdf-editor'],
  "rotate pdf": ['pdf-rotate-pages'],
  "delete pages": ['pdf-delete-pages'],
  "reorder pages": ['pdf-page-reorder-duplicate'],
  "pdf to jpg": ['pdf-to-jpg-converter'],
  "pdf to png": ['pdf-to-png-converter'],
  "pdf to text": ['pdf-to-plain-text-converter'],
  "pdf to markdown": ['pdf-to-markdown-converter'],
  "markdown to pdf": ['markdown-to-pdf-converter'],
  "pdf to powerpoint": ['pdf-to-powerpoint-converter'],
  "jpg to pdf": ['images-png-heic-to-pdf-converter'],
  "image to pdf": ['images-png-heic-to-pdf-converter'],
  "heic to pdf": ['images-png-heic-to-pdf-converter'],
  "extract images": ['pdf-image-extractor'],
  "highlight": ['pdf-editor'],
  "email": ['email-to-pdf-converter', 'html-email-signature-generator', 'email-subject-line-inbox-previewer'],
  "compress image": ['image-compressor'],
  "compress photo": ['image-compressor'],
  "reduce image": ['image-compressor'],
  "resize image": ['image-resizer', 'image-cropper'],
  "resize": ['image-resizer'],
  "crop": ['image-cropper'],
  "jpg to png": ['jpg-png-converter'],
  "png to jpg": ['jpg-png-converter'],
  "webp": ['webp-to-jpg-png-svg-converter'],
  "heic": ['heic-to-jpg-png-converter'],
  "avif": ['avif-to-jpg-png-converter'],
  "svg": ['png-svg-converter', 'svg-path-optimizer-minifier', 'svg-to-react-vue-component-converter'],
  "gif": ['gif-maker-from-images'],
  "color picker": ['image-color-picker'],
  "palette": ['color-palette-generator'],
  "gradient": ['css-linear-radial-conic-gradient-generator', 'css-mesh-gradient-generator-png-exporter'],
  "exif": ['exif-gps-metadata-remover'],
  "remove watermark": ['image-watermark-eraser'],
  "youtube thumbnail": ['youtube-thumbnail-downloader'],
  "favicon": ['image-to-favicon-apple-touch-icon-tester'],
  "bulk convert": ['bulk-image-format-converter'],
  "word count": ['word-character-counter'],
  "character count": ['word-character-counter'],
  "case converter": ['slug-camelcase-snakecase-pascalcase-batch-converter', 'quick-text-formatter'],
  "uppercase": ['slug-camelcase-snakecase-pascalcase-batch-converter', 'quick-text-formatter'],
  "lowercase": ['slug-camelcase-snakecase-pascalcase-batch-converter', 'quick-text-formatter'],
  "snake case": ['slug-camelcase-snakecase-pascalcase-batch-converter'],
  "camel case": ['slug-camelcase-snakecase-pascalcase-batch-converter'],
  "diff": ['text-diff-side-by-side-redline-comparer'],
  "compare text": ['text-diff-side-by-side-redline-comparer'],
  "remove duplicates": ['list-converter-duplicate-line-remover'],
  "sort lines": ['line-sorter-shuffler-prefix-suffix-adder'],
  "find and replace": ['find-replace-with-regex-batch-processor', 'text-replacement-tool'],
  "lorem": ['lorem-ipsum-generator'],
  "dummy text": ['lorem-ipsum-generator'],
  "markdown table": ['markdown-table-generator-formatter'],
  "readability": ['readability-prose-grader'],
  "roman numerals": ['roman-numerals-numbers-to-words-converters'],
  "anagram": ['word-unscrambler'],
  "unscramble words": ['word-unscrambler'],
  "alt": ['alt-text-quality-checker-character-counter'],
  "subtitle": ['subtitle-transcript-extractor', 'subtitle-time-shifter-converter'],
  "srt": ['subtitle-transcript-extractor', 'subtitle-time-shifter-converter'],
  "citation": ['citation-bibtex-formatter'],
  "json": ['json-formatter-validator-tree-viewer', 'csv-to-json-converter'],
  "format json": ['json-formatter-validator-tree-viewer'],
  "validate json": ['json-formatter-validator-tree-viewer'],
  "csv": ['csv-to-json-converter'],
  "csv to json": ['csv-to-json-converter'],
  "sql": ['sql-query-formatter'],
  "format sql": ['sql-query-formatter'],
  "regex": ['javascript-regex-tester-match-highlighter'],
  "jwt": ['jwt-decoder'],
  "token": ['jwt-decoder'],
  "uuid": ['uuid-generator'],
  "guid": ['uuid-generator'],
  "base64": ['base64-text-file-encoder-decoder'],
  "hash": ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  "sha": ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  "sha256": ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  "password": ['strong-password-generator'],
  "url encode": ['url-percent-encoder-decoder'],
  "url decode": ['url-percent-encoder-decoder'],
  "timestamp": ['batch-unix-epoch-iso-8601-rfc-2822-converter'],
  "epoch": ['batch-unix-epoch-iso-8601-rfc-2822-converter'],
  "cron": ['cron-expression-builder-next-run-simulator'],
  "chmod": ['unix-chmod-permission-calculator'],
  "permissions": ['unix-chmod-permission-calculator'],
  "cidr": ['ipv4-ipv6-cidr-subnet-calculator'],
  "subnet": ['ipv4-ipv6-cidr-subnet-calculator'],
  "docker": ['docker-run-to-docker-composeyml-converter'],
  "gitignore": ['multi-stack-gitignore-generator'],
  "commit": ['conventional-commits-message-builder'],
  "semver": ['semver-range-precedence-tester'],
  "curl": ['curl-to-code-converter'],
  "yaml": ['yaml-json-toml-xml-four-way-converter'],
  "xml": ['yaml-json-toml-xml-four-way-converter', 'xml-html-entity-escaper'],
  "minify": ['html-css-js-minifier-beautifier'],
  "beautify": ['html-css-js-minifier-beautifier'],
  "px to rem": ['px-rem-em-pt-converter'],
  "contrast": ['wcag-aa-aaa-color-contrast-checker'],
  "wcag": ['wcag-aa-aaa-color-contrast-checker'],
  "accessibility": ['wcag-aa-aaa-color-contrast-checker'],
  "color": ['color-code-converter', 'image-color-picker', 'color-palette-generator'],
  "scheme": ['json-schema-validator-generator'],
  "json to sql": ['json-to-sql-insert-statement-generator'],
  "hex": ['color-code-converter', 'base-n-programmer-calculator'],
  "binary": ['base-n-programmer-calculator', 'binary-text-translator'],
  "miles to km": ['miles-kilometers-converter'],
  "km to miles": ['miles-kilometers-converter'],
  "celsius to fahrenheit": ['celsius-fahrenheit-converter'],
  "fahrenheit to celsius": ['celsius-fahrenheit-converter'],
  "kg to lbs": ['lbs-kg-converter'],
  "lbs to kg": ['lbs-kg-converter'],
  "liters to gallons": ['liters-gallons-converter'],
  "inches to cm": ['inch-cm-mm-converter'],
  "feet to meters": ['inches-feet-converter'],
  "unit": ['miles-kilometers-converter', 'lbs-kg-converter', 'celsius-fahrenheit-converter'],
  "metric": ['miles-kilometers-converter', 'lbs-kg-converter'],
  "imperial": ['miles-kilometers-converter', 'lbs-kg-converter'],
  "currency": ['live-170-currency-converter'],
  "exchange rate": ['live-170-currency-converter'],
  "time zone": ['time-zone-converter'],
  "oven temperature": ['oven-temperature-gas-mark-converter'],
  "invoice": ['gst-vat-invoice-generator', 'purchase-order-proforma-invoice-generator'],
  "bill": ['gst-vat-invoice-generator'],
  "receipt": ['payment-receipt-generator-with-paid-stamp'],
  "pay stub": ['pay-stub-generator'],
  "payslip": ['pay-stub-generator'],
  "resume": ['ats-friendly-resume-builder'],
  "cv": ['ats-friendly-resume-builder'],
  "ats": ['ats-friendly-resume-builder'],
  "email signature": ['html-email-signature-generator'],
  "qr code": ['qr-code-generator'],
  "qr": ['qr-code-generator'],
  "barcode": ['barcode-generator'],
  "utm": ['utm-campaign-url-builder-batch-tagger'],
  "business card": ['business-card-vcard-qr-studio'],
  "nda": ['mutual-one-way-nda-pdf-generator'],
  "privacy policy": ['static-privacy-policy-cookie-notice-generator'],
  "terms of service": ['terms-of-service-eula-template-builder'],
  "license": ['open-source-license-picker-license-generator'],
  "proposal": ['freelance-project-quote-proposal-pdf-builder'],
  "timesheet": ['billable-time-tracker-timesheet-csv-pdf-exporter'],
  "open graph": ['open-graph-meta-tag-checker'],
  "subject line": ['email-subject-line-inbox-previewer'],
  "timer": ['countdown-timer-with-alarm-presets', 'pomodoro-focus-timer'],
  "alarm": ['countdown-timer-with-alarm-presets'],
  "pomodoro": ['pomodoro-focus-timer'],
  "focus": ['pomodoro-focus-timer'],
  "random": ['random-number-generator', 'spin-the-wheel-raffle-picker'],
  "spin wheel": ['spin-the-wheel-raffle-picker'],
  "raffle": ['spin-the-wheel-raffle-picker'],
  "dice": ['dice-roller-tabletop-rpg-probability-visualizer'],
  "world clock": ['world-clock-overlapping-working-hours-finder'],
  "sleep": ['sleep-cycle-bedtime-wake-time-planner'],
  "hydration": ['daily-hydration-sweat-loss-estimator'],
  "recipe": ['recipe-scaler-bakers-percentage-calculator'],
  "fuel": ['fuel-economy-road-trip-cost-splitter'],
  "chess clock": ['chess-clock-multi-player-turn-timer'],
  "bracket": ['tournament-bracket-generator'],
  "packing": ['smart-trip-packing-list-builder'],
  "meeting": ['meeting-agenda-action-item-minutes-builder'],
  "game": ['2048-offline-puzzle-game']
};

export interface SearchMatchResult {
  tool: ToolItem;
  userCategory: UserCategoryId;
  matchScore: number;
  matchField: 'title' | 'description' | 'tag' | 'synonym';
  highlightSnippet: string;
}

// Simple Levenshtein distance for typo tolerance
function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const val = a[i - 1] === b[j - 1] ? row[j - 1] : Math.min(row[j - 1], prev, row[j]) + 1;
      row[j - 1] = prev;
      prev = val;
    }
    row[b.length] = prev;
  }
  return row[b.length];
}

/**
 * Typo-tolerant, synonym-powered search over ready tools.
 * Searches titles, descriptions, tags, and common everyday intent synonyms.
 */
export function searchToolsSmart(
  query: string,
  userCategory?: string,
  limit = 40
): SearchMatchResult[] {
  const cleanQ = query.trim().toLowerCase();
  const pool = READY_POOL;

  if (!cleanQ) {
    let list = pool;
    if (userCategory && userCategory !== 'all') {
      list = list.filter(t => getUserCategoryForTool(t) === userCategory);
    }
    return list.slice(0, limit).map(t => ({
      tool: t,
      userCategory: getUserCategoryForTool(t),
      matchScore: 1,
      matchField: 'title',
      highlightSnippet: t.title
    }));
  }

  const queryWords = cleanQ.split(/\s+/).filter(Boolean);
  const results: SearchMatchResult[] = [];

  // Check synonym map
  const synonymMatchedSlugs = new Set<string>();
  for (const [phrase, targetSlugs] of Object.entries(SYNONYM_MAP)) {
    if (cleanQ === phrase || cleanQ.includes(phrase) || phrase.includes(cleanQ)) {
      for (const s of targetSlugs) {
        synonymMatchedSlugs.add(s);
      }
    } else {
      // Check 1-char typo in phrase
      for (const qw of queryWords) {
        if (qw.length >= 3 && levenshteinDistance(qw, phrase) <= 1) {
          for (const s of targetSlugs) {
            synonymMatchedSlugs.add(s);
          }
        }
      }
    }
  }

  for (const tool of pool) {
    const uCat = getUserCategoryForTool(tool);
    if (userCategory && userCategory !== 'all' && uCat !== userCategory) {
      continue;
    }

    const titleLower = tool.title.toLowerCase();
    const descLower = tool.description.toLowerCase();
    const slugLower = tool.slug.toLowerCase();
    const tagsLower = tool.tags.map(t => t.toLowerCase());

    let score = 0;
    let matchField: 'title' | 'description' | 'tag' | 'synonym' = 'title';

    // 1. Direct synonym match (High priority)
    if (synonymMatchedSlugs.has(tool.slug) || synonymMatchedSlugs.has(tool.id)) {
      score += 150;
      matchField = 'synonym';
    }

    // 2. Exact or substring match in Title
    if (titleLower === cleanQ) {
      score += 200;
      matchField = 'title';
    } else if (titleLower.includes(cleanQ)) {
      score += 100;
      matchField = 'title';
    }

    // 3. Exact or substring match in Slug
    if (slugLower.includes(cleanQ)) {
      score += 60;
      if (score < 100) matchField = 'title';
    }

    // 4. Match in Tags
    if (tagsLower.some(t => t === cleanQ || t.includes(cleanQ))) {
      score += 40;
      if (score < 100) matchField = 'tag';
    }

    // 5. Match in Description
    if (descLower.includes(cleanQ)) {
      score += 30;
      if (score < 50) matchField = 'description';
    }

    // 6. Typo tolerance across title words
    const titleWords = titleLower.split(/[\s-]+/).filter(Boolean);
    for (const qw of queryWords) {
      if (qw.length >= 3) {
        for (const tw of titleWords) {
          if (tw.startsWith(qw)) {
            score += 25;
          } else {
            const dist = levenshteinDistance(qw, tw);
            if (dist === 1 && qw.length >= 4) {
              score += 20;
            } else if (dist === 2 && qw.length >= 6) {
              score += 10;
            }
          }
        }
      }
    }

    if (score > 0) {
      results.push({
        tool,
        userCategory: uCat,
        matchScore: score,
        matchField,
        highlightSnippet: matchField === 'description' ? tool.description : tool.title
      });
    }
  }

  // Sort descending by match score
  results.sort((a, b) => b.matchScore - a.matchScore);
  return results.slice(0, limit);
}
