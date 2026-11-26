/**
 * Find a word or phrase on a page and say where it is, so a person can highlight or black out every match in one go.
 * The input is what PDF.js reports for a page: runs of text with a position and a width. A run is cut in proportion to
 * the characters, which is accurate enough for a box that sits over the word.
 */

export interface TextRun {
  text: string;
  /** Left edge and baseline, in points, on the page as displayed (y grows downwards). */
  x: number;
  y: number;
  /** Width of the whole run, and the font height. */
  width: number;
  height: number;
}

export interface FoundBox { x: number; y: number; w: number; h: number; text: string }

/** Every place `query` occurs in the runs of one page (case ignored). A phrase must lie inside a single run. */
export function findTextBoxes(runs: TextRun[], query: string): FoundBox[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [];
  const found: FoundBox[] = [];
  for (const run of runs) {
    const hay = run.text.toLowerCase();
    if (hay === '' || run.width <= 0) continue;
    const per = run.width / run.text.length;
    let from = 0;
    for (;;) {
      const at = hay.indexOf(needle, from);
      if (at < 0) break;
      const pad = Math.max(0.5, run.height * 0.08);
      found.push({
        x: run.x + at * per - 0.5,
        y: run.y - run.height * 0.85 - pad,
        w: needle.length * per + 1,
        h: run.height * 1.05 + pad * 2,
        text: run.text.slice(at, at + needle.length)
      });
      from = at + Math.max(1, needle.length);
    }
  }
  return found;
}
