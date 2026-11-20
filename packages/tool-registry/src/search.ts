import { ToolItem } from '@banao/shared-types';
import { ALL_TOOLS } from './tools-data';
import { getUserCategoryForTool, UserCategoryId } from './categories';

const READY_POOL = ALL_TOOLS.filter(t => t.status !== 'hidden');

// Common user search synonyms mapping everyday requests to canonical tool slugs
export const SYNONYM_MAP: Record<string, string[]> = {
  // Financial & Calculators
  'emi': ['mortgage-amortization-calculator', 'loan-payment-calculator'],
  'loan': ['loan-payment-calculator', 'mortgage-amortization-calculator'],
  'home loan': ['mortgage-amortization-calculator'],
  'car loan': ['loan-payment-calculator'],
  'interest': ['investment-compound-growth-calculator', 'mortgage-amortization-calculator'],
  'compound': ['investment-compound-growth-calculator'],
  'sip': ['investment-compound-growth-calculator'],
  '4%': ['retirement-savings-projector'],
  'fire': ['retirement-savings-projector'],
  'retirement': ['retirement-savings-projector'],
  'salary': ['salary-converter', 'paycheck-tax-deduction-estimator'],
  'hourly': ['salary-converter'],
  'paycheck': ['paycheck-tax-deduction-estimator'],
  'tax': ['paycheck-tax-deduction-estimator', 'discount-sale-price-calculator', 'gst-vat-invoice-generator'],
  'vat': ['gst-vat-invoice-generator', 'discount-sale-price-calculator'],
  'gst': ['gst-vat-invoice-generator'],
  'tip': ['tip-bill-splitter-calculator'],
  'discount': ['discount-sale-price-calculator'],
  'sale': ['discount-sale-price-calculator'],
  'split': ['tip-bill-splitter-calculator', 'pdf-splitter'],
  'bmi': ['bmi-calculator'],
  'weight': ['bmi-calculator'],
  'calorie': ['daily-calorie-bmr-tdee-calculator'],
  'bmr': ['daily-calorie-bmr-tdee-calculator'],
  'tdee': ['daily-calorie-bmr-tdee-calculator'],
  'percentage': ['percentage-calculator'],
  'ratio': ['percentage-calculator', 'aspect-ratio-letterbox-pillarbox-calculator'],
  'aspect ratio': ['aspect-ratio-letterbox-pillarbox-calculator'],
  'screen size': ['aspect-ratio-letterbox-pillarbox-calculator'],

  // PDF Operations
  'pdf join': ['pdf-merger'],
  'join pdf': ['pdf-merger'],
  'combine pdf': ['pdf-merger'],
  'bind pdf': ['pdf-merger'],
  'merge': ['pdf-merger'],
  'pdf compress': ['pdf-compressor'],
  'compress pdf': ['pdf-compressor'],
  'shrink pdf': ['pdf-compressor'],
  'reduce pdf': ['pdf-compressor'],
  'sign pdf': ['pdf-e-signature-pad'],
  'sign': ['pdf-e-signature-pad'],
  'signature': ['pdf-e-signature-pad', 'html-email-signature-generator'],
  'redact': ['pdf-true-text-redactor'],
  'blackout': ['pdf-true-text-redactor'],
  'watermark': ['pdf-add-text-watermark'],
  'stamp': ['payment-receipt-generator-with-paid-stamp', 'pdf-add-text-watermark'],
  'pdf to text': ['pdf-to-plain-text-converter'],
  'pdf text': ['pdf-to-plain-text-converter'],
  'pdf to markdown': ['pdf-to-markdown-converter'],
  'markdown to pdf': ['markdown-to-pdf-converter'],
  'email to pdf': ['email-to-pdf-converter'],
  'eml': ['email-to-pdf-converter'],

  // Image & Photos
  'compress photo': ['image-compressor'],
  'shrink photo': ['image-compressor'],
  'compress image': ['image-compressor'],
  'reduce image': ['image-compressor'],
  'crop': ['image-crop-canvas'],
  'crop photo': ['image-crop-canvas'],
  'jpg to png': ['jpg-png-converter'],
  'png to jpg': ['jpg-png-converter'],
  'webp': ['webp-to-jpg-png-svg-converter'],
  'svg': ['png-svg-converter', 'svg-path-optimizer-minifier'],
  'color picker': ['image-color-picker-dominant-palette'],
  'palette': ['color-palette-generator', 'image-color-picker-dominant-palette'],
  'gradient': ['css-linear-radial-conic-gradient-generator', 'css-mesh-gradient-generator'],
  'linkedin': ['linkedin-profile-frame-editor'],
  'profile frame': ['linkedin-profile-frame-editor'],
  'gps': ['great-circle-distance-haversine'],

  // Converters & Units
  'miles to km': ['miles-kilometers-converter'],
  'km to miles': ['miles-kilometers-converter'],
  'celsius to fahrenheit': ['celsius-fahrenheit-converter'],
  'fahrenheit to celsius': ['celsius-fahrenheit-converter'],
  'kg to lbs': ['lbs-kg-converter'],
  'lbs to kg': ['lbs-kg-converter'],
  'liters to gallons': ['liters-gallons-converter'],
  'inches to cm': ['inch-cm-mm-converter'],
  'feet to meters': ['feet-cm-meters-miles-converter'],
  'unit': ['miles-kilometers-converter', 'lbs-kg-converter', 'celsius-fahrenheit-converter'],
  'metric': ['miles-kilometers-converter', 'lbs-kg-converter'],
  'imperial': ['miles-kilometers-converter', 'lbs-kg-converter'],
  'base64': ['base64-text-file-encoder-decoder'],
  'hash': ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  'sha': ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  'sha256': ['sha-1-sha-256-sha-384-sha-512-hash-generator'],
  'timestamp': ['batch-unix-epoch-iso-8601-rfc-2822-converter'],
  'epoch': ['batch-unix-epoch-iso-8601-rfc-2822-converter'],
  'unix time': ['batch-unix-epoch-iso-8601-rfc-2822-converter'],
  'hex': ['color-code-converter'],
  'roman': ['roman-numerals-numbers-to-words-converters'],
  'storage': ['storage-bandwidth-converter'],
  'bandwidth': ['storage-bandwidth-converter'],
  'mb to gb': ['storage-bandwidth-converter'],

  // Developer & Security
  'json': ['json-formatter-validator-tree-viewer', 'csv-to-json-converter'],
  'format json': ['json-formatter-validator-tree-viewer'],
  'validate json': ['json-formatter-validator-tree-viewer'],
  'csv': ['csv-to-json-converter'],
  'csv to json': ['csv-to-json-converter'],
  'regex': ['javascript-regex-tester-match-highlighter'],
  'jwt': ['jwt-token-decoder'],
  'token': ['jwt-token-decoder'],
  'uuid': ['uuid-generator'],
  'guid': ['uuid-generator'],
  'sql': ['sql-query-formatter'],
  'format sql': ['sql-query-formatter'],
  'cron': ['cron-expression-human-readable-explainer'],
  'docker': ['docker-run-to-docker-composeyml-converter'],
  'chmod': ['chmod-calculator-unix-permission-generator'],
  'password': ['password-entropy-crack-time-estimator'],
  'qr code': ['qr-code-generator'],
  'qr': ['qr-code-generator'],
  'barcode': ['barcode-generator-ean-upc-code128'],
  'contrast': ['wcag-aa-aaa-color-contrast-checker'],
  'wcag': ['wcag-aa-aaa-color-contrast-checker'],
  'url encode': ['url-percent-encoder-decoder'],
  'url decode': ['url-percent-encoder-decoder'],

  // Professional & Business
  'invoice': ['gst-vat-invoice-generator'],
  'bill': ['gst-vat-invoice-generator'],
  'receipt': ['payment-receipt-generator-with-paid-stamp'],
  'pay stub': ['pay-stub-generator'],
  'payslip': ['pay-stub-generator'],
  'salary slip': ['pay-stub-generator'],
  'resume': ['ats-friendly-resume-builder'],
  'cv': ['ats-friendly-resume-builder'],
  'ats': ['ats-friendly-resume-builder'],
  'email signature': ['html-email-signature-generator'],
  'timer': ['countdown-timer-with-alarm-sound', 'pomodoro-focus-timer'],
  'alarm': ['countdown-timer-with-alarm-sound'],
  'stopwatch': ['multi-lap-split-time-stopwatch'],
  'pomodoro': ['pomodoro-focus-timer'],
  'focus': ['pomodoro-focus-timer'],
  'word count': ['word-character-counter'],
  'character count': ['word-character-counter'],
  'diff': ['side-by-side-text-diff-checker'],
  'case': ['slug-camelcase-snakecase-pascalcase-batch-converter'],
  'uppercase': ['slug-camelcase-snakecase-pascalcase-batch-converter'],
  'lowercase': ['slug-camelcase-snakecase-pascalcase-batch-converter'],

  // Fun & Creative
  '2048': ['2048-offline-puzzle-game'],
  'game': ['2048-offline-puzzle-game'],
  'words': ['scrabble-word-finder-anagram-solver'],
  'lorem': ['lorem-ipsum-generator'],
  'dummy text': ['lorem-ipsum-generator']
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
