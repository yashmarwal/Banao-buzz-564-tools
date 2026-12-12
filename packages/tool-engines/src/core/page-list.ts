/**
 * "Which pages?" as people type it: 1-3, 5   |   2-last   |   5-   |   odd   |   even   |   all
 * One parser for every PDF tool, so a typo is told to the person instead of quietly doing something else
 * (the old code dropped a bad page without a word, or deleted page 2 when the list could not be read).
 */

import { ToolUserError } from './define-tool';

export interface PageListOptions {
  /** The id of the input box the message points at. */
  field: string;
  /** Keep the order typed, allow repeats and a backwards range (5-3 gives 5, 4, 3). For reordering. Default: sorted, no repeats. */
  ordered?: boolean;
  /** Treat an empty box as every page. Default: an empty box is a mistake. */
  emptyMeansAll?: boolean;
}

/** Zero-based page positions. Throws a ToolUserError that says exactly what is wrong. */
export function parsePageList(raw: unknown, total: number, options: PageListOptions): number[] {
  const { field, ordered = false, emptyMeansAll = false } = options;
  const fail = (title: string, message: string): never => {
    throw new ToolUserError(title, message, `Write pages like 1-3, 5 or 2-last. This PDF has ${total} page${total === 1 ? '' : 's'}.`, field);
  };
  const text = String(raw ?? '').toLowerCase().replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-').trim();
  const all = Array.from({ length: total }, (_, i) => i);
  if (text === '') {
    if (emptyMeansAll) return all;
    return fail('Which pages?', 'Type the pages you want, for example 1-3, 5.');
  }

  const toPage = (token: string, part: string): number => {
    if (token === 'last') return total;
    if (!/^\d+$/.test(token)) return fail('That page list is not clear', `"${part}" is not a page number or range.`);
    const n = Number(token);
    if (n < 1 || n > total) return fail('That page does not exist', `Page ${n} is not in this PDF.`);
    return n;
  };

  const out: number[] = [];
  for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
    if (part === 'all') { out.push(...all); continue; }
    if (part === 'odd') { out.push(...all.filter((i) => i % 2 === 0)); continue; }
    if (part === 'even') { out.push(...all.filter((i) => i % 2 === 1)); continue; }
    const range = part.match(/^([^-]+)?-([^-]+)?$/);
    if (range) {
      if (!range[1] && !range[2]) return fail('That page list is not clear', `"${part}" is not a page number or range.`);
      const from = range[1] ? toPage(range[1], part) : 1;
      const to = range[2] ? toPage(range[2], part) : total; // "5-" runs to the end
      if (from > to && !ordered) return fail('That range goes backwards', `"${part}" goes backwards. Write it as ${to}-${from}.`);
      if (from <= to) for (let p = from; p <= to; p++) out.push(p - 1);
      else for (let p = from; p >= to; p--) out.push(p - 1);
      continue;
    }
    out.push(toPage(part, part) - 1);
  }
  if (out.length === 0) return fail('Which pages?', 'No pages were picked.');
  return ordered ? out : Array.from(new Set(out)).sort((a, b) => a - b);
}
