/**
 * Extended Text, Prose, Regex & Financial Engines
 * 100% Client-Side RAM Execution
 * Zero Data Retention
 */

export interface RegexMatchItem {
  index: number;
  length: number;
  fullMatch: string;
  groups: Record<string, string>;
  groupList: string[];
}

export interface RegexTestResult {
  valid: boolean;
  pattern: string;
  flags: string;
  testStringLength: number;
  matchCount: number;
  matches: RegexMatchItem[];
  highlightedSegments: { text: string; isMatch: boolean; matchIndex?: number }[];
  explanation: {
    flagsDescription: string;
    hasGlobal: boolean;
    hasCaseInsensitive: boolean;
    hasMultiline: boolean;
    hasDotAll: boolean;
  };
}

export interface MarkdownResult {
  html: string;
  wordCount: number;
  charCount: number;
  headingCount: number;
  paragraphCount: number;
  linkCount: number;
}

export interface DiscountTipResult {
  originalPrice: number;
  originalPriceFormatted: string;
  discountPercent: number;
  discountAmount: number;
  discountAmountFormatted: string;
  priceAfterDiscount: number;
  priceAfterDiscountFormatted: string;
  taxPercent: number;
  taxAmount: number;
  taxAmountFormatted: string;
  tipPercent: number;
  tipAmount: number;
  tipAmountFormatted: string;
  totalBill: number;
  totalBillFormatted: string;
  splitCount: number;
  perPersonBill: number;
  perPersonBillFormatted: string;
  savingsPercentage: string;
}

/**
 * Robust Client-Side Regex Tester & Match Explainer
 */
export function testRegex(pattern: string, flags = 'g', testString = ''): RegexTestResult {
  if (!pattern) {
    throw new Error('Regular expression pattern cannot be empty.');
  }

  // Sanitize flags: only allow g, i, m, s, u, y
  const safeFlags = Array.from(new Set(flags.split('').filter(f => 'gimsu'.includes(f)))).join('');

  let reg: RegExp;
  try {
    reg = new RegExp(pattern, safeFlags);
  } catch (err: any) {
    throw new Error(`Invalid Regular Expression: ${err.message}`);
  }

  const matches: RegexMatchItem[] = [];
  const highlightedSegments: { text: string; isMatch: boolean; matchIndex?: number }[] = [];

  // If no 'g' flag, make a global clone for finding all matches safely
  const searchRegex = new RegExp(pattern, safeFlags.includes('g') ? safeFlags : safeFlags + 'g');

  let match: RegExpExecArray | null;
  let lastIndex = 0;
  let safetyLoop = 0;

  while ((match = searchRegex.exec(testString)) !== null && safetyLoop < 1000) {
    safetyLoop++;
    const matchStart = match.index;
    const matchEnd = searchRegex.lastIndex;

    // Segment before match
    if (matchStart > lastIndex) {
      highlightedSegments.push({
        text: testString.slice(lastIndex, matchStart),
        isMatch: false
      });
    }

    // Matched segment
    const matchedText = match[0];
    highlightedSegments.push({
      text: matchedText,
      isMatch: true,
      matchIndex: matches.length + 1
    });

    matches.push({
      index: matchStart,
      length: matchedText.length,
      fullMatch: matchedText,
      groups: match.groups ? { ...match.groups } : {},
      groupList: match.slice(1)
    });

    lastIndex = matchEnd;

    // Prevent infinite loop on zero-width matches
    if (match[0].length === 0) {
      searchRegex.lastIndex++;
      if (searchRegex.lastIndex > testString.length) break;
    }
  }

  // Trailing segment after last match
  if (lastIndex < testString.length) {
    highlightedSegments.push({
      text: testString.slice(lastIndex),
      isMatch: false
    });
  }

  const flagDescriptions: string[] = [];
  if (safeFlags.includes('g')) flagDescriptions.push('Global (find all matches rather than stopping after first)');
  if (safeFlags.includes('i')) flagDescriptions.push('Case-insensitive (ignore letter case)');
  if (safeFlags.includes('m')) flagDescriptions.push('Multiline (^ and $ match start and end of line)');
  if (safeFlags.includes('s')) flagDescriptions.push('DotAll (. matches newline characters)');
  if (safeFlags.includes('u')) flagDescriptions.push('Unicode (treat pattern as unicode code points)');

  return {
    valid: true,
    pattern,
    flags: safeFlags,
    testStringLength: testString.length,
    matchCount: matches.length,
    matches,
    highlightedSegments,
    explanation: {
      flagsDescription: flagDescriptions.join(', ') || 'Standard matching',
      hasGlobal: safeFlags.includes('g'),
      hasCaseInsensitive: safeFlags.includes('i'),
      hasMultiline: safeFlags.includes('m'),
      hasDotAll: safeFlags.includes('s')
    }
  };
}

/**
 * Zero-Dependency Markdown to HTML Renderer
 */
/**
 * Only allow link targets that cannot execute script. Anything else is rendered as plain text.
 * Quotes are percent-encoded so the value cannot break out of the href attribute.
 */
function safeMarkdownHref(raw: string): string | null {
  const url = raw.trim();
  if (!/^(https?:\/\/|mailto:|tel:|\/|#|\.\/|\.\.\/)/i.test(url)) return null;
  return url.replace(/"/g, '%22').replace(/'/g, '%27').replace(/</g, '%3C').replace(/>/g, '%3E');
}

export function renderMarkdownToHtml(markdown: string): MarkdownResult {
  const raw = String(markdown || '');
  if (!raw.trim()) {
    return {
      html: '<p class="text-gray-400 italic">No content to preview.</p>',
      wordCount: 0,
      charCount: 0,
      headingCount: 0,
      paragraphCount: 0,
      linkCount: 0
    };
  }

  let headingCount = 0;
  let linkCount = 0;

  // Escape raw HTML entities first to prevent XSS
  let text = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (```lang ... ```)
  text = text.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_, _lang, code) => {
    return `<pre class="p-3 my-2 bg-gray-900 text-gray-100 rounded-md font-mono text-xs overflow-x-auto"><code>${code.trim()}</code></pre>`;
  });

  // Inline code (`...`)
  text = text.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-blue-600 dark:text-blue-400 font-mono text-xs">$1</code>');

  // Headings
  text = text.replace(/^### (.*$)/gim, (_, content) => {
    headingCount++;
    return `<h3 class="text-base font-bold text-gray-900 dark:text-white mt-4 mb-2">${content}</h3>`;
  });
  text = text.replace(/^## (.*$)/gim, (_, content) => {
    headingCount++;
    return `<h2 class="text-lg font-bold text-gray-900 dark:text-white mt-5 mb-2.5 border-b border-gray-200 dark:border-gray-800 pb-1">${content}</h2>`;
  });
  text = text.replace(/^# (.*$)/gim, (_, content) => {
    headingCount++;
    return `<h1 class="text-xl font-extrabold text-gray-900 dark:text-white mt-6 mb-3 border-b border-gray-200 dark:border-gray-800 pb-1.5">${content}</h1>`;
  });

  // Blockquotes (> ...)
  text = text.replace(/^\> (.*$)/gim, '<blockquote class="border-l-4 border-blue-600 pl-3 my-2 italic text-gray-600 dark:text-gray-300 text-sm">$1</blockquote>');

  // Bold & Italic
  text = text.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Links [text](url) — unsafe schemes (javascript:, data:, vbscript:) render as plain text
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const href = safeMarkdownHref(String(url));
    if (!href) return label;
    linkCount++;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 underline hover:text-blue-700">${label}</a>`;
  });

  // Horizontal rules (--- or ***)
  text = text.replace(/^(?:---|\*\*\*)$/gim, '<hr class="my-4 border-gray-200 dark:border-gray-800" />');

  // Unordered list items (- item or * item)
  text = text.replace(/^\s*[-*]\s+(.*$)/gim, '<li class="ml-4 list-disc text-sm text-gray-700 dark:text-gray-300 leading-relaxed">$1</li>');

  // Ordered list items (1. item)
  text = text.replace(/^\s*\d+\.\s+(.*$)/gim, '<li class="ml-4 list-decimal text-sm text-gray-700 dark:text-gray-300 leading-relaxed">$1</li>');

  // Paragraphs
  const paragraphs = text
    .split(/\n\s*\n/)
    .map(p => {
      const trimmed = p.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('<h') || trimmed.startsWith('<pre') || trimmed.startsWith('<blockquote') || trimmed.startsWith('<hr') || trimmed.startsWith('<li')) {
        return trimmed;
      }
      return `<p class="my-2 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">${trimmed.replace(/\n/g, '<br />')}</p>`;
    })
    .filter(Boolean);

  const finalHtml = paragraphs.join('\n');
  const words = raw.trim().split(/\s+/).filter(Boolean);

  return {
    html: finalHtml,
    wordCount: words.length,
    charCount: raw.length,
    headingCount,
    paragraphCount: paragraphs.length,
    linkCount
  };
}

/**
 * Complete Commercial Discount, Tax & Tip Calculator
 */
import { formatMoney } from './currency';

export function calculateDiscountAndTip(
  originalPrice: number,
  discountPercent = 0,
  taxPercent = 0,
  tipPercent = 0,
  splitCount = 1,
  currency = 'INR'
): DiscountTipResult {
  const orig = Math.max(0, originalPrice || 0);
  const discPct = Math.min(100, Math.max(0, discountPercent || 0));
  const taxPct = Math.max(0, taxPercent || 0);
  const tipPct = Math.max(0, tipPercent || 0);
  const split = Math.max(1, parseInt(String(splitCount), 10) || 1);

  const discountAmount = Math.round((orig * (discPct / 100)) * 100) / 100;
  const priceAfterDiscount = Math.round((orig - discountAmount) * 100) / 100;

  const taxAmount = Math.round((priceAfterDiscount * (taxPct / 100)) * 100) / 100;
  const tipAmount = Math.round((priceAfterDiscount * (tipPct / 100)) * 100) / 100;

  const totalBill = Math.round((priceAfterDiscount + taxAmount + tipAmount) * 100) / 100;
  const perPersonBill = Math.round((totalBill / split) * 100) / 100;

  const savingsPct = orig > 0 ? `${Math.round((discountAmount / orig) * 100)}%` : '0%';

  function fmt(val: number) {
    return formatMoney(val, currency);
  }

  return {
    originalPrice: orig,
    originalPriceFormatted: fmt(orig),
    discountPercent: discPct,
    discountAmount,
    discountAmountFormatted: fmt(discountAmount),
    priceAfterDiscount,
    priceAfterDiscountFormatted: fmt(priceAfterDiscount),
    taxPercent: taxPct,
    taxAmount,
    taxAmountFormatted: fmt(taxAmount),
    tipPercent: tipPct,
    tipAmount,
    tipAmountFormatted: fmt(tipAmount),
    totalBill,
    totalBillFormatted: fmt(totalBill),
    splitCount: split,
    perPersonBill,
    perPersonBillFormatted: fmt(perPersonBill),
    savingsPercentage: savingsPct
  };
}
