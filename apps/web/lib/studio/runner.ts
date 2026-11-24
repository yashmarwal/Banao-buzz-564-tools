/**
 * Runs a chain of certified engines and turns the raw ResultViews into a pack.
 * This is the same `runToolEngine` the individual tool pages use — the studio
 * adds sequencing, shared inputs and a combined deliverable, not new maths.
 */

import {
  getToolDefinition,
  runToolEngine,
  ToolUserError,
  type FieldSpec
} from '@banao/tool-engines';
import type { Brief, StudioField } from './playbooks';

export interface StepDownload {
  filename: string;
  content: string | Blob | Uint8Array;
  mimeType?: string;
}

export interface StepOutcome {
  slug: string;
  role: string;
  adds: string;
  title: string;
  href: string;
  ok: boolean;
  durationMs: number;
  headline?: string;
  subheadline?: string;
  details?: Array<{ label: string; value: string | number }>;
  copyText?: string;
  download?: StepDownload;
  /** Raw engine output, used only to derive cross-step totals. */
  raw?: any;
  error?: { title: string; message: string; suggestion: string };
}

export interface ChainStep {
  slug: string;
  role: string;
  adds: string;
  inputs: (brief: Brief) => Record<string, unknown>;
}

export async function runStep(step: ChainStep, brief: Brief): Promise<StepOutcome> {
  const tool = getToolDefinition(step.slug);
  const base: StepOutcome = {
    slug: step.slug,
    role: step.role,
    adds: step.adds,
    title: tool?.title || step.slug,
    href: `/tool/${step.slug}`,
    ok: false,
    durationMs: 0
  };

  const inputs: Record<string, unknown> = { ...step.inputs(brief) };
  // Boolean fields arrive from the shared form as "true"/"false" strings; the
  // engines expect real booleans, and Boolean("false") would be true.
  for (const field of tool?.inputs || []) {
    if (field.type === 'boolean' || field.type === 'toggle' || field.type === 'checkbox') {
      const value = inputs[field.id];
      if (typeof value === 'string') inputs[field.id] = value === 'true';
    }
  }

  const result = await runToolEngine(step.slug, {
    ...inputs,
    currency: String(brief.currency || 'INR')
  });

  if (!result.success) {
    const err = result.error;
    const isUserError = err instanceof ToolUserError;
    return {
      ...base,
      durationMs: result.durationMs,
      error: {
        title: isUserError ? err.title : 'Could not run this step',
        message: err?.message || 'Unknown error',
        suggestion: isUserError ? err.suggestion : 'Check the brief and try again.'
      }
    };
  }

  const view = result.resultView || {};
  const download = view.download
    ? {
        filename: String(view.download.filename || `${step.slug}.txt`),
        content: view.download.content,
        mimeType: view.download.mimeType
      }
    : undefined;

  return {
    ...base,
    ok: true,
    durationMs: result.durationMs,
    headline: typeof view.headline === 'string' ? view.headline : undefined,
    subheadline: typeof view.subheadline === 'string' ? view.subheadline : undefined,
    details: Array.isArray(view.details)
      ? view.details
          .filter((d: any) => d && d.label !== undefined)
          .map((d: any) => ({ label: String(d.label), value: d.value }))
      : undefined,
    copyText: typeof view.copyText === 'string' ? view.copyText : undefined,
    download,
    raw: result.output
  };
}

export async function runChain(
  steps: ChainStep[],
  brief: Brief,
  onStep?: (outcome: StepOutcome, index: number) => void
): Promise<StepOutcome[]> {
  const outcomes: StepOutcome[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    const outcome = await runStep(steps[i], brief);
    outcomes.push(outcome);
    onStep?.(outcome, i);
  }
  return outcomes;
}

export function buildPack(
  title: string,
  brief: Brief,
  outcomes: StepOutcome[],
  derived: Array<{ label: string; value: string }> = []
): string {
  const currency = String(brief.currency || 'INR');
  const lines: string[] = [];
  const date = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  lines.push(`# ${title}`);
  lines.push(`Prepared ${date} · ${currency}`);
  lines.push('');

  const briefEntries = Object.entries(brief).filter(([key]) => key !== 'currency');
  if (briefEntries.length) {
    lines.push('## Brief');
    for (const [key, value] of briefEntries) {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
      const text = String(value).replace(/\n/g, ' / ');
      lines.push(`- ${label}: ${text}`);
    }
    lines.push('');
  }

  for (const outcome of outcomes) {
    lines.push(`## ${outcome.role} — ${outcome.title}`);
    if (outcome.ok) {
      if (outcome.headline) lines.push(`**${outcome.headline}**`);
      if (outcome.subheadline) lines.push(outcome.subheadline);
      if (outcome.details?.length) {
        for (const detail of outcome.details) {
          lines.push(`- ${detail.label}: ${detail.value}`);
        }
      }
      if (!outcome.details?.length && outcome.copyText) {
        lines.push(outcome.copyText);
      }
      if (outcome.download) {
        lines.push(`- File produced: ${outcome.download.filename}`);
      }
    } else {
      lines.push(`Could not run: ${outcome.error?.message || 'unknown error'}`);
    }
    lines.push('');
  }

  if (derived.length) {
    lines.push('## Totals & checks');
    for (const line of derived) {
      lines.push(`- ${line.label}: ${line.value}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('Generated by Buzz Studio. Every figure above comes from the listed tool engine, run on the brief at the top.');
  return lines.join('\n');
}

export function packFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'buzz-pack'}-pack.md`;
}

export function downloadResult(download: StepDownload): void {
  try {
    const blob =
      download.content instanceof Blob
        ? download.content
        : download.content instanceof Uint8Array
          ? new Blob([download.content as unknown as BlobPart], {
              type: download.mimeType || 'application/octet-stream'
            })
          : new Blob([String(download.content)], {
              type: download.mimeType || 'text/plain;charset=utf-8'
            });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = download.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (error) {
    console.error('[studio] download failed', error);
  }
}

export function downloadText(filename: string, text: string, mime = 'text/markdown;charset=utf-8'): void {
  downloadResult({ filename, content: text, mimeType: mime });
}

/** Merge the real declared inputs of several tools into one shared brief form. */
export function fieldsForSlugs(slugs: string[]): StudioField[] {
  const merged = new Map<string, StudioField>();
  for (const slug of slugs) {
    const def = getToolDefinition(slug);
    if (!def) continue;
    for (const field of def.inputs) {
      maybeAddField(merged, field);
    }
  }
  return [...merged.values()];
}

function maybeAddField(merged: Map<string, StudioField>, field: FieldSpec): void {
  if (field.type === 'file') return;
  if (field.id === 'currency') return;
  if (merged.has(field.id)) return;

  const type: StudioField['type'] =
    field.type === 'number' || field.type === 'slider'
      ? 'number'
      : field.type === 'select'
        ? 'select'
        : field.type === 'textarea'
          ? 'textarea'
          : field.type === 'date'
            ? 'date'
            : field.type === 'toggle' || field.type === 'boolean' || field.type === 'checkbox'
              ? 'select'
              : 'text';

  merged.set(field.id, {
    id: field.id,
    label: field.label,
    type,
    unit: field.unit,
    help: field.help,
    placeholder: field.placeholder,
    defaultValue:
      field.type === 'toggle' || field.type === 'boolean' || field.type === 'checkbox'
        ? String(Boolean(field.defaultValue))
        : (field.defaultValue as string | number | undefined),
    required: field.required,
    min: field.min,
    max: field.max,
    step: field.step,
    options:
      field.type === 'toggle' || field.type === 'boolean' || field.type === 'checkbox'
        ? [
            { label: 'No', value: 'false' },
            { label: 'Yes', value: 'true' }
          ]
        : field.options
  });
}

export function toolNeedsFiles(slug: string): boolean {
  const def = getToolDefinition(slug);
  if (!def) return false;
  if (def.needs?.includes('file')) return true;
  return def.inputs.some(field => field.type === 'file');
}

