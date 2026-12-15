/**
 * Pure helpers shared by every surface that runs a tool (tool page, Studio tab, mobile).
 * No imports on purpose: they are unit-tested directly with node:test.
 * Anything that needs the engines (e.g. the human-readable report) is passed in as a function.
 */

interface FieldLike {
  id: string;
  type: string;
  defaultValue?: any;
  min?: number;
}

interface DefinitionLike {
  inputs: FieldLike[];
  examples?: Array<{ values?: Record<string, any> }>;
  startBlank?: boolean;
}

export interface DownloadFile {
  filename: string;
  mimeType: string;
  content: string | Uint8Array | Blob;
}

const BOOLEAN_TYPES = new Set(['checkbox', 'toggle', 'boolean']);

/** "@today", "@today+30": a date relative to the person's own today (same rule as the engines' date-tokens). */
export function resolveDateTokens<T extends Record<string, any>>(values: T): T {
  const out: Record<string, any> = {};
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  for (const k of Object.keys(values)) {
    const v = values[k];
    const m = typeof v === 'string' ? /^@today([+-]\d+)?$/.exec(v) : null;
    if (m) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (m[1] ? Number(m[1]) : 0));
      out[k] = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    } else out[k] = v;
  }
  return out as T;
}

/**
 * Starting values for a tool's form: field defaults, then the first example, then currency.
 * With no definition (legacy tools) the caller's fallback is returned untouched.
 */
export function initialInputsFor(
  def: DefinitionLike | null,
  fallback: Record<string, any>,
  currency: string
): Record<string, any> {
  if (!def) return fallback;

  const initial: Record<string, any> = {};
  for (const f of def.inputs) {
    // A document the person writes about themselves starts empty: text and amounts blank, choices and percentages kept.
    const blank = def.startBlank && (f.type === 'text' || f.type === 'textarea' || f.type === 'string' || f.type === 'date' || (f.type === 'number' && !String((f as any).unit || '').includes('%')));
    if (blank) initial[f.id] = '';
    else if (f.defaultValue !== undefined) initial[f.id] = f.defaultValue;
    else if (f.type === 'number') initial[f.id] = f.min ?? 0;
    else if (BOOLEAN_TYPES.has(f.type)) initial[f.id] = false;
    else initial[f.id] = '';
  }
  const example = def.startBlank ? undefined : def.examples?.[0]?.values;
  if (example) Object.assign(initial, example);
  // Boxes drawn on a picture belong to the person's own picture. An example never pre-marks one: pressing Run on a
  // freshly added photo would otherwise quietly change a corner of it.
  for (const f of def.inputs) if (f.type === 'region') initial[f.id] = '';
  initial.currency = currency;
  return resolveDateTokens(initial);
}

/**
 * Is there anything worth copying? A file result (a merged PDF) whose only text is the tool's one-line caption has
 * nothing to copy: its useful part is the download. Results with real text, or no file at all, can always be copied.
 */
export function canCopyResult(output: any): boolean {
  if (output === null || output === undefined) return false;
  if (typeof output !== 'object') return true;
  const hasFile = output.download && output.download.content !== undefined && output.download.content !== null;
  if (!hasFile) return true;
  const hasText = Boolean(output.textResult || output.copyText);
  return hasText && !output.textIsCaption;
}

/** Text placed on the clipboard for a result. */
export function resolveCopyText(output: any, humanText: () => string): string {
  return typeof output === 'object' && output !== null
    ? output.copyText || humanText()
    : String(output);
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

/** The file a result should download, or null when there is nothing to download. */
export function resolveDownload(output: any, slug: string, humanText: () => string): DownloadFile | null {
  if (!output) return null;

  const d = output.download;
  if (d && d.content !== undefined && d.content !== null) {
    const fallbackMime =
      typeof d.content === 'string'
        ? 'text/plain'
        : d.content instanceof Uint8Array
          ? 'application/octet-stream'
          : (d.content as Blob).type || 'application/octet-stream';
    return { filename: d.filename, mimeType: d.mimeType || fallbackMime, content: d.content };
  }

  const table = output.table;
  if (table && Array.isArray(table.headers) && Array.isArray(table.rows) && table.rows.length > 0) {
    const lines = [
      table.headers.map(csvCell).join(','),
      ...table.rows.map((row: unknown[]) => row.map(csvCell).join(','))
    ];
    // UTF-8 BOM so Excel reads ₹ and other non-ASCII correctly instead of as ANSI.
    return { filename: `${slug}-schedule.csv`, mimeType: 'text/csv;charset=utf-8;', content: '﻿' + lines.join('\n') };
  }

  const text = typeof output === 'object' ? output.textResult || humanText() : String(output);
  return { filename: `${slug}-result.txt`, mimeType: 'text/plain;charset=utf-8;', content: text };
}
