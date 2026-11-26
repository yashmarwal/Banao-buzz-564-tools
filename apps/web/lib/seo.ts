import { SITE_NAME } from './site';

/** What search engines show before they cut a title or description off. Kept as hard limits for every page. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;
export const DESCRIPTION_MIN = 70;

const len = (s: string) => [...s].length;

/**
 * "{Tool} — Free Online Tool | Banao Buzz" when it fits in 60 characters; otherwise shorter forms. The tool's own name,
 * which is what people search for, is always kept whole and first.
 */
export function toolTitle(name: string): string {
  const candidates = [`${name} — Free Online Tool | ${SITE_NAME}`, `${name} — Free Online | ${SITE_NAME}`, `${name} | ${SITE_NAME}`, name];
  for (const t of candidates) if (len(t) <= TITLE_MAX) return t;
  const words = name.split(' ');
  while (words.length > 1 && len(words.join(' ')) > TITLE_MAX) words.pop();
  return words.join(' ');
}

/** A description that is never cut off by a search engine: whole sentences up to 155 characters, or a clean cut at a word. */
export function fitDescription(text: string): string {
  const d = text.replace(/\s+/g, ' ').trim();
  if (len(d) <= DESCRIPTION_MAX) return d;
  const sentences = d.match(/[^.!?]+[.!?]+(\s|$)/g) || [];
  let out = '';
  for (const s of sentences) {
    if (len(out + s) > DESCRIPTION_MAX) break;
    out += s;
  }
  if (len(out.trim()) >= 90) return out.trim();
  const cut = [...d].slice(0, DESCRIPTION_MAX - 3).join('').replace(/\s+\S*$/, '').replace(/[,;:\-—\s]+$/, '');
  return `${cut}…`;
}

/** The description of a tool page: what the tool does, then what makes the site different (when there is room). */
export function toolDescription(description: string): string {
  const base = description.replace(/\s+/g, ' ').trim();
  const withSuffix = `${base} Free, instant, and runs 100% in your browser with zero data uploads.`;
  return fitDescription(withSuffix);
}

/** "{Group}: Free Online Tools | Banao Buzz", shortened if the group's name is long. */
export function categoryTitle(name: string): string {
  for (const t of [`${name}: Free Online Tools | ${SITE_NAME}`, `${name} Tools | ${SITE_NAME}`, name]) if (len(t) <= TITLE_MAX) return t;
  return name;
}

/** What the group is for, how many tools it holds, and the promise of the site. */
export function categoryDescription(about: string, count: number): string {
  return fitDescription(`${about} ${count} free tools that run in your browser, with no upload.`);
}

/** Any title text, cut at a whole word if it is longer than a search result can show. */
export function fitTitleText(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (len(t) <= TITLE_MAX) return t;
  const cut = [...t].slice(0, TITLE_MAX - 1).join('').replace(/\s+\S*$/, '').replace(/[,;:\-—\s]+$/, '');
  return `${cut}…`;
}
