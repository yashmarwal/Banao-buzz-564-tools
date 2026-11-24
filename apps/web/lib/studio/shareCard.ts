/**
 * Renders a shareable plan card to a PNG, entirely in the browser.
 * Same information as the WhatsApp message, laid out to be readable in a chat.
 */

import { money } from './money';

interface PlanCardInput {
  title: string;
  kind: string;
  optionName: string;
  when: string;
  place: string;
  perHead: number;
  currency: string;
  people: string[];
  organiser: string;
  inviteLink: string;
  locked: boolean;
}

const INK = '#171326';
const PAPER = '#FFF6E8';
const ACCENT = '#5B3DF5';
const MINT = '#38D6A4';
const SUN = '#FFC83D';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = candidate;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (!lines.length) return [''];
  if (lines.length === maxLines) {
    // Trim the final line so it never spills past the card edge.
    let last = lines[maxLines - 1];
    while (ctx.measureText(last).width > maxWidth && last.length > 1) {
      last = last.slice(0, -2);
    }
    lines[maxLines - 1] = last;
  }
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawPlanCard(canvas: HTMLCanvasElement, input: PlanCardInput): void {
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  // Outer ink frame
  ctx.fillStyle = INK;
  roundRect(ctx, 32, 32, width - 64, height - 64, 40);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 40, 40, width - 80, height - 80, 34);
  ctx.fill();

  const left = 88;
  const right = width - 88;
  const contentWidth = right - left;

  // Header
  ctx.fillStyle = ACCENT;
  ctx.font = '800 26px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText('BUZZ TOGETHER', left, 128);

  ctx.fillStyle = INK;
  ctx.font = '800 24px Nunito, "Segoe UI", Arial, sans-serif';
  const kindWidth = ctx.measureText(input.kind.toUpperCase()).width + 44;
  ctx.fillStyle = MINT;
  roundRect(ctx, right - kindWidth, 92, kindWidth, 52, 26);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(input.kind.toUpperCase(), right - kindWidth + 22, 126);

  // Title
  ctx.fillStyle = INK;
  ctx.font = '800 62px Nunito, "Segoe UI", Arial, sans-serif';
  const titleLines = wrapText(ctx, input.title || 'Our plan', contentWidth, 2);
  let y = 230;
  for (const line of titleLines) {
    ctx.fillText(line, left, y);
    y += 72;
  }

  // Divider
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left, y + 8);
  ctx.lineTo(right, y + 8);
  ctx.stroke();
  y += 70;

  if (input.optionName) {
    ctx.fillStyle = '#7A7191';
    ctx.font = '800 22px Nunito, "Segoe UI", Arial, sans-serif';
    ctx.fillText(input.locked ? 'LOCKED IN' : 'LEADING PICK', left, y);
    y += 54;

    ctx.fillStyle = INK;
    ctx.font = '800 52px Nunito, "Segoe UI", Arial, sans-serif';
    for (const line of wrapText(ctx, input.optionName, contentWidth, 2)) {
      ctx.fillText(line, left, y);
      y += 62;
    }

    ctx.fillStyle = '#4B4363';
    ctx.font = '700 32px Nunito, "Segoe UI", Arial, sans-serif';
    if (input.when) {
      ctx.fillText(input.when, left, y + 8);
      y += 48;
    }
    if (input.place) {
      for (const line of wrapText(ctx, input.place, contentWidth, 1)) {
        ctx.fillText(line, left, y + 8);
        y += 48;
      }
    }
    y += 24;
  }

  // Per-head sticker
  const stickerHeight = 168;
  ctx.fillStyle = SUN;
  roundRect(ctx, left, y, contentWidth, stickerHeight, 28);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '800 22px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText('EACH PERSON', left + 32, y + 46);
  ctx.font = '800 84px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText(money(input.perHead, input.currency, 0), left + 30, y + 132);
  ctx.font = '700 24px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${input.people.length} people`, right - 190, y + 132);
  y += stickerHeight + 60;

  // People
  ctx.fillStyle = '#7A7191';
  ctx.font = '800 22px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText("WHO'S IN", left, y);
  y += 46;
  ctx.fillStyle = INK;
  ctx.font = '700 30px Nunito, "Segoe UI", Arial, sans-serif';
  const names = input.people.length ? input.people : ['Nobody yet'];
  let column = 0;
  let rowY = y;
  for (const name of names.slice(0, 10)) {
    const x = left + column * (contentWidth / 2);
    const trimmed = name.length > 20 ? `${name.slice(0, 19)}…` : name;
    ctx.fillText(trimmed, x, rowY);
    column += 1;
    if (column === 2) {
      column = 0;
      rowY += 46;
    }
  }

  // Footer
  ctx.strokeStyle = '#EADCC6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(left, height - 210);
  ctx.lineTo(right, height - 210);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '800 28px Nunito, "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Started by ${input.organiser || 'the organiser'}`, left, height - 156);

  ctx.fillStyle = '#7A7191';
  ctx.font = '700 22px Nunito, "Segoe UI", Arial, sans-serif';
  const linkLines = wrapText(ctx, input.inviteLink.replace(/^https?:\/\//, ''), contentWidth, 2);
  let linkY = height - 112;
  for (const line of linkLines) {
    ctx.fillText(line, left, linkY);
    linkY += 30;
  }
}

export async function downloadPlanCard(input: PlanCardInput): Promise<void> {
  const canvas = document.createElement('canvas');
  drawPlanCard(canvas, input);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = (input.title || 'plan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  anchor.href = url;
  anchor.download = `${slug || 'plan'}-card.png`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
