/**
 * Draws one repository as a portrait card on a canvas and saves it as a JPG. Runs in the browser only. What the card
 * says and how its text fits come from lib/discovery/card.ts, so they are tested there.
 */
import { CARD_WIDTH, CARD_HEIGHT, cardFileName, factsFor, wrapText, type CardSource } from '@/lib/discovery/card';
import { SITE_URL } from '@/lib/site';

const INK = '#1B1B1F';
const BODY = '#2A2930';
const MUTED = '#5D5A66';
const PAPER = '#FFF7E8';
const WHITE = '#FFFFFF';
const SUN = '#FFD23F';
const MINT = '#CFF5E4';
const CORAL = '#FF7A6B';
const FONT = '"Segoe UI", system-ui, -apple-system, Helvetica, Arial, sans-serif';

const PAD = 84;
const FRAME = { x: 56, y: 56, w: CARD_WIDTH - 112, h: CARD_HEIGHT - 112 };

const fontFor = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Text wrapped to a box, with the font set first so the measurements are right. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, weight: number, size: number, maxLines: number): string[] {
  return wrapText(text, maxWidth, (s) => {
    ctx.font = fontFor(weight, size);
    return ctx.measureText(s).width;
  }, maxLines);
}

function writeLines(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, lineHeight: number, color: string): number {
  ctx.fillStyle = color;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/** The card, drawn at 1080 by 1350 pixels. Resolves once the fonts are ready. */
export async function drawRepoCard(entry: CardSource, reportDate: string): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw the card.');
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  // paper, then the card with a hard shadow and a heavy outline
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = INK;
  roundRect(ctx, FRAME.x + 14, FRAME.y + 14, FRAME.w, FRAME.h, 48);
  ctx.fill();
  ctx.fillStyle = WHITE;
  roundRect(ctx, FRAME.x, FRAME.y, FRAME.w, FRAME.h, 48);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  roundRect(ctx, FRAME.x, FRAME.y, FRAME.w, FRAME.h, 48);
  ctx.stroke();

  const left = FRAME.x + PAD;
  const right = FRAME.x + FRAME.w - PAD;
  const innerW = right - left;

  // header: the brand and the report date
  let y = FRAME.y + 56;
  ctx.font = fontFor(700, 28);
  ctx.fillStyle = MUTED;
  ctx.fillText('BANAO BUZZ · OPEN-SOURCE REPORT', left, y);
  ctx.textAlign = 'right';
  ctx.fillText(reportDate, right, y);
  ctx.textAlign = 'left';
  y += 60;

  // the field, and a hidden-gem tag when the model picked it as one
  const field = [entry.industry, entry.category].filter(Boolean).join(' · ') || 'General';
  ctx.font = fontFor(800, 30);
  const chipW = ctx.measureText(field).width + 48;
  ctx.fillStyle = MINT;
  roundRect(ctx, left, y, chipW, 56, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(field, left + 24, y + 12);
  if (entry.hidden_gem) {
    const gem = 'Hidden gem';
    ctx.font = fontFor(800, 30);
    const gemW = ctx.measureText(gem).width + 48;
    const gx = left + chipW + 16;
    ctx.fillStyle = CORAL;
    roundRect(ctx, gx, y, gemW, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(gem, gx + 24, y + 12);
  }
  y += 56 + 48;

  // the name (up to two lines) and the score badge on the right
  const scoreW = 200;
  const nameLines = fit(ctx, entry.name, innerW - scoreW - 32, 800, 76, 2);
  writeLines(ctx, nameLines, left, y, 88, INK);
  ctx.fillStyle = SUN;
  roundRect(ctx, right - scoreW, y, scoreW, 96, 24);
  ctx.fill();
  ctx.stroke();
  ctx.font = fontFor(800, 44);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(`${entry.usefulness_score}/10`, right - scoreW / 2, y + 24);
  ctx.textAlign = 'left';
  y += nameLines.length * 88 + 24;

  // what it does (up to three lines)
  const descLines = fit(ctx, entry.description, innerW, 500, 34, 3);
  y = writeLines(ctx, descLines, left, y, 46, BODY) + 36;

  // six facts in two columns
  const colW = (innerW - 40) / 2;
  factsFor(entry).forEach((fact, i) => {
    const fx = left + (i % 2) * (colW + 40);
    const fy = y + Math.floor(i / 2) * 150;
    ctx.font = fontFor(700, 22);
    ctx.fillStyle = MUTED;
    ctx.fillText(fact.label.toUpperCase(), fx, fy);
    const valueLines = fit(ctx, fact.value, colW, 800, 30, 2);
    writeLines(ctx, valueLines, fx, fy + 34, 38, INK);
  });
  y += 3 * 150 + 14;

  // the verdict, in a box
  const verdictLines = fit(ctx, `Verdict: ${entry.verdict}`, innerW - 48, 800, 34, 1);
  ctx.fillStyle = SUN;
  roundRect(ctx, left, y, innerW, 100, 24);
  ctx.fill();
  ctx.stroke();
  ctx.font = fontFor(800, 34);
  ctx.fillStyle = INK;
  ctx.fillText(verdictLines[0] ?? '', left + 24, y + 32);

  // footer: where the project lives, and the site
  const footerY = FRAME.y + FRAME.h - 74;
  const repoPath = entry.url.replace(/^https:\/\//, '');
  const siteHost = SITE_URL.replace(/^https?:\/\//, '');
  ctx.font = fontFor(600, 26);
  ctx.fillStyle = MUTED;
  const repoLine = fit(ctx, repoPath, innerW - 300, 600, 26, 1)[0] ?? repoPath;
  ctx.fillText(repoLine, left, footerY);
  ctx.textAlign = 'right';
  ctx.font = fontFor(800, 26);
  ctx.fillStyle = INK;
  ctx.fillText(siteHost, right, footerY);
  ctx.textAlign = 'left';

  return canvas;
}

/** Draws the card and saves it to the device as a JPG. */
export async function downloadRepoCard(entry: CardSource, reportDate: string): Promise<void> {
  const canvas = await drawRepoCard(entry, reportDate);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('The card could not be saved as an image.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = cardFileName(entry.name);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
