/**
 * What a repository card shows, and how its text fits. Pure: no browser, no canvas. The browser draws the card from
 * these results (see components/discover/drawRepoCard.ts), and the tests check them directly.
 */

/** The card is drawn at this size: a portrait image that reads well on a phone. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

/** The fields of one report entry that a card uses. */
export interface CardSource {
  name: string;
  url: string;
  industry?: string;
  category: string;
  description: string;
  stars: number;
  forks: number;
  license: string | null;
  last_updated: string;
  pricing: string;
  self_hosting: string;
  key_features: string[];
  verdict: string;
  usefulness_score: number;
  hidden_gem: boolean;
}

export interface CardFact {
  label: string;
  value: string;
}

const count = (n: number) => n.toLocaleString('en-IN');
const day = (iso: string) => (iso ? iso.slice(0, 10) : 'not stated');

/** The six facts a card shows, in reading order. Anything GitHub does not give is "not stated", never guessed. */
export function factsFor(e: CardSource): CardFact[] {
  return [
    { label: 'Stars', value: count(e.stars) },
    { label: 'Forks', value: count(e.forks) },
    { label: 'License', value: e.license ?? 'not stated on GitHub' },
    { label: 'Pricing', value: e.pricing || 'not stated' },
    { label: 'Self-hosting', value: e.self_hosting || 'not stated' },
    { label: 'Last updated', value: day(e.last_updated) }
  ];
}

/** The name of the downloaded image: lower case, letters and digits joined by dashes, never empty. */
export function cardFileName(name: string): string {
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `banao-buzz-${slug || 'project'}.jpg`;
}

/**
 * Splits text into lines no wider than maxWidth, using the given measure (the width of a string in pixels). A word
 * too wide for a line is broken by letter. When there are more lines than maxLines, the text is cut and the last
 * line ends with an ellipsis. Nothing is lost when the text fits in maxLines.
 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number, maxLines = Infinity): string[] {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  const flush = () => {
    if (line) lines.push(line);
    line = '';
  };
  for (const word of words) {
    if (measure(word) > maxWidth) {
      // a word that cannot fit on a line of its own: break it by letter
      flush();
      let piece = '';
      for (const ch of word) {
        if (piece && measure(piece + ch) > maxWidth) {
          lines.push(piece);
          piece = ch;
        } else {
          piece += ch;
        }
      }
      line = piece;
      continue;
    }
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= maxWidth) {
      line = next;
    } else {
      flush();
      line = word;
    }
  }
  flush();
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}
