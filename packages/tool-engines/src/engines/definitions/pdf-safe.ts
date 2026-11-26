/**
 * Small guards for the tools that draw a PDF with pdf-lib, so a document is never wrong or broken because of what was
 * typed: text that cannot be printed is refused with a plain sentence, numbers are read the way people write them
 * (₹1,500), and a bad number is an error that names the line, never "NaN" on the page.
 */
import type { PDFFont } from 'pdf-lib';
import { ToolUserError } from '../../core/define-tool';

/** Look-alike characters the built-in PDF font does not have, written with ones it does. */
const SWAPS: Array<[RegExp, string]> = [
  [/[‘’‚‛′]/g, "'"],
  [/[“”„″]/g, '"'],
  [/[‐-―−]/g, '-'],
  [/…/g, '...'],
  [/₹/g, 'Rs '],
  [/[    ]/g, ' '],
  [/[\r\n\t\u000B\u000C]+/g, ' ']
];

/** The text as it will be printed: tidy, and checked against what the font can draw. Refuses what it cannot draw. */
export function printable(font: PDFFont, text: unknown, label: string, fieldId?: string): string {
  let t = String(text ?? '');
  for (const [pattern, replacement] of SWAPS) t = t.replace(pattern, replacement);
  t = t.replace(/\s+/g, ' ').trim();
  for (const ch of t) {
    try {
      font.encodeText(ch);
    } catch {
      throw new ToolUserError(
        `${label} has a letter this PDF cannot print`,
        `"${label}" contains "${ch}", which the PDF font does not have yet.`,
        'Please write it with English letters (A-Z), numbers and common punctuation.',
        fieldId
      );
    }
  }
  return t;
}

/** Cuts text that is too wide for its space, ending with "...", so nothing runs off the page. */
export function fitText(font: PDFFont, text: string, size: number, maxWidth: number): string {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > maxWidth) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}

/** "₹1,500", "Rs. 1,50,000.50", "$12.5" or "800" as a number; null when it is not a plain amount. */
export function parseAmount(text: string): number | null {
  const s = text.trim().replace(/^(?:rs\.?|inr|usd|eur|gbp|[₹$€£])\s*/i, '').replace(/\s/g, '');
  if (!/^(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** A number typed in a box: a real number inside the allowed range, or a clear error. */
export function readNumber(raw: unknown, label: string, opts: { min: number; max: number; fieldId?: string }): number {
  const value = typeof raw === 'number' ? raw : parseAmount(String(raw ?? ''));
  if (value === null || !Number.isFinite(value) || value < opts.min || value > opts.max) {
    throw new ToolUserError(
      `Check ${label.toLowerCase()}`,
      `${label} must be a number between ${opts.min} and ${opts.max.toLocaleString('en-US')}.`,
      'Type just the number, for example 1500 or 12.5.',
      opts.fieldId
    );
  }
  return value;
}

export interface InvoiceLine { description: string; qty: number; unitPrice: number; total: number }

export const MAX_INVOICE_LINES = 25;
const MAX_NUMBER = 1_000_000_000;
const AMOUNT = String.raw`(?:rs\.?\s*|inr\s*|usd\s*|eur\s*|gbp\s*|[₹$€£]\s*)?\d[\d,]*(?:\.\d+)?`;
const THREE = new RegExp(String.raw`^(.*\S)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(${AMOUNT})\s*$`, 'i'); // Item, Qty, Price
const TWO = new RegExp(String.raw`^(.*\S)\s*,\s*(${AMOUNT})\s*$`, 'i'); // Item, Price

/**
 * "Item, Quantity, Price" per line. A description may itself contain commas, and a price may have a currency sign and
 * thousands commas. Every problem names the line, so nobody has to guess which one is wrong.
 */
export function parseInvoiceLines(text: string, font: PDFFont): InvoiceLine[] {
  const rows = text.split('\n').map((line, i) => ({ line: line.trim(), n: i + 1 })).filter((r) => r.line !== '');
  if (rows.length === 0) {
    throw new ToolUserError('Add a line item', 'The invoice has no line items.', 'Write one per line, like: Web design, 2, 1500', 'items');
  }
  if (rows.length > MAX_INVOICE_LINES) {
    throw new ToolUserError(
      'Too many line items',
      `An invoice page holds up to ${MAX_INVOICE_LINES} lines and you have ${rows.length}.`,
      `Remove ${rows.length - MAX_INVOICE_LINES} lines, or make two invoices.`,
      'items'
    );
  }
  const shape = 'Write each line as: Item, Quantity, Price (for example: Web design, 2, 1500)';
  return rows.map(({ line, n }) => {
    const three = THREE.exec(line);
    const two = three ? null : TWO.exec(line);
    const m = three ?? two;
    if (!m) {
      const negative = /,\s*-\s*\d/.test(line);
      throw new ToolUserError(
        negative ? 'A price cannot be negative' : `Line ${n} needs a quantity and a price`,
        negative ? `Line ${n} ("${line.slice(0, 40)}") has a negative price.` : `Line ${n} ("${line.slice(0, 40)}") needs a quantity and a price.`,
        shape,
        'items'
      );
    }
    const qty = three ? Number(m[2]) : 1;
    const unitPrice = parseAmount(m[three ? 3 : 2]);
    if (unitPrice === null) {
      throw new ToolUserError(`Line ${n} has a price that is not a number`, `Line ${n} ("${line.slice(0, 40)}") has a price that is not a number.`, shape, 'items');
    }
    if (!(qty > 0)) throw new ToolUserError('Quantity must be more than 0', `Line ${n}: the quantity must be more than 0.`, shape, 'items');
    if (qty > MAX_NUMBER || unitPrice > MAX_NUMBER || qty * unitPrice > MAX_NUMBER * 1000) {
      throw new ToolUserError('A number is too large', `Line ${n}: the quantity or price is too large for an invoice.`, 'Check the zeros.', 'items');
    }
    const description = printable(font, m[1], `Line ${n} description`, 'items');
    if (description === '') throw new ToolUserError(`Line ${n} needs a description`, `Line ${n} has no item name.`, shape, 'items');
    return { description, qty, unitPrice, total: Math.round(qty * unitPrice * 100) / 100 };
  });
}
