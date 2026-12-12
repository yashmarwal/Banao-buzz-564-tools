/**
 * Which tools show their answer as you type, with no Run step. A word counter, a unit converter and a loan calculator
 * are expected to answer straight away, the way a pocket calculator does. A tool is left out when answering on every
 * keystroke would be wrong:
 *  - it needs a file (the person must choose one first),
 *  - it makes something random (a new password on every key press would be useless),
 *  - it builds a document or a PDF (that is a deliberate "create" action),
 *  - it is a live screen (timer, game) or already has its own live preview.
 */
import { isLiveTool } from '@/lib/studio/liveTools';

const NOT_LIVE = new Set([
  // random on every run
  'uuid-generator', 'strong-password-generator', 'random-number-generator', 'spin-the-wheel-raffle-picker',
  'dice-roller-tabletop-rpg-probability-visualizer', 'tournament-bracket-generator', 'lorem-ipsum-generator',
  // builds a document: the person presses Create when the form is ready
  'ats-friendly-resume-builder', 'freelance-project-quote-proposal-pdf-builder', 'purchase-order-proforma-invoice-generator',
  'static-privacy-policy-cookie-notice-generator', 'terms-of-service-eula-template-builder', 'mutual-one-way-nda-pdf-generator',
  'billable-time-tracker-timesheet-csv-pdf-exporter', 'meeting-agenda-action-item-minutes-builder',
  // looks something up from the web
  'youtube-thumbnail-downloader'
]);

export function isAutoRunTool(
  tool: { id: string; slug?: string; categoryId?: string; isOnline?: boolean },
  def: { needs?: string[]; inputs?: Array<{ type: string }>; livePreview?: unknown } | undefined | null
): boolean {
  if (!def) return false;
  const slug = tool.slug || tool.id;
  if (isLiveTool(tool) || NOT_LIVE.has(slug) || tool.isOnline) return false;
  if (tool.categoryId === 'pdf') return false;
  if (def.livePreview) return false;
  if ((def.needs ?? []).includes('file') || (def.inputs ?? []).some((i) => i.type === 'file' || i.type === 'region')) return false;
  return true;
}
