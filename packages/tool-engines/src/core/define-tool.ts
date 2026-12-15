/**
 * Core Tool Definition Framework (Section 3.1 & 3.3)
 * Every tool computes strictly from real user inputs, produces a human ResultView,
 * and handles validation errors with friendly guidance without technical jargon.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'toggle'
  | 'checkbox'
  | 'boolean'
  | 'file'
  /** Boxes drawn on the uploaded picture, as fractions of its size: [{ x, y, w, h }, ...] */
  | 'region'
  | 'date'
  | 'time'
  | 'datetime'
  | 'color'
  | 'slider'
  | 'string';

export interface FieldOption {
  label: string;
  value: string | number;
}

export interface FieldSpec {
  id: string;
  label: string;
  type: FieldType;
  unit?: string;                          // e.g. "$", "%", "years", "px", "MB", "km"
  help?: string;                          // Plain English guidance beneath field
  placeholder?: string;
  defaultValue?: any;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: FieldOption[];
  /** Number fields: common values shown as one-tap chips under the box (tip 10, 15, 18, 20). */
  presets?: number[];
  inputMode?: 'numeric' | 'decimal' | 'text' | 'tel' | 'url' | 'email';
  accept?: string;                        // for file inputs, e.g. "application/pdf", "image/*"
  maxFileSizeMb?: number;
  /** File inputs: let the person choose several files and keep adding more (merge PDFs, images to PDF). */
  multiple?: boolean;
  validate?: (value: any) => string | null;
}

export interface ResultDetailItem {
  label: string;
  value: string | number;
}

export interface ResultTable {
  headers: string[];
  rows: (string | number)[][];
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export interface ResultPreview {
  type: 'image' | 'pdf' | 'audio' | 'svg' | 'html';
  dataUrl?: string;
  svgContent?: string;
  htmlContent?: string;
}

export interface ResultDownload {
  filename: string;
  content: string | Blob | Uint8Array;
  mimeType: string;
}

export interface ResultView {
  headline: string;                       // The one big answer ("Your Monthly Payment: $1,896.20")
  subheadline?: string;
  badge?: string | { label: string; color?: string };
  details?: ResultDetailItem[];
  table?: ResultTable;
  preview?: ResultPreview;
  textResult?: string;                    // Converted text box with one-click Copy
  copyText?: string;                      // Exact text placed on clipboard
  download?: ResultDownload;
  dataUrl?: string;
  customViewer?: string;                  // Specialized widget (e.g. countdown, qr, invoice)
  customData?: any;
  [key: string]: any;
}

export class ToolUserError extends Error {
  title: string;
  suggestion: string;
  fieldId?: string;

  constructor(title: string, message: string, suggestion: string, fieldId?: string) {
    super(message);
    this.name = 'ToolUserError';
    this.title = title;
    this.suggestion = suggestion;
    this.fieldId = fieldId;
  }
}

export interface RunFile {
  name: string;
  type?: string;
  size?: number;
  data?: Uint8Array | ArrayBuffer | string;
  bytes?: Uint8Array | ArrayBuffer;
  dataUrl?: string;
  [key: string]: any;
}

export interface RunContext {
  signal?: AbortSignal;
  onProgress?: (progress: number, statusText?: string) => void;
  files?: RunFile[];
  [key: string]: any;
}

export type ToolStatus = 'ready' | 'hidden' | 'beta';

export interface ToolExample<I = any> {
  label: string;
  values: I;
  expected?: unknown;
}

export type ToolInputValues = Record<string, any>;

export interface ToolDefinition<I = any, O = any> {
  id: string;                             // Exact registry id/slug, unique
  slug: string;                           // Canonical URL slug
  title: string;                          // Plain language title
  summary: string;                        // One plain sentence non-technical summary
  category: string;
  categoryId: string;
  status: ToolStatus;
  needs?: Array<'text' | 'file' | 'camera' | 'microphone' | 'network' | 'gpu'>;
  inputs: FieldSpec[];
  examples: ToolExample<any>[];
  /** The form opens empty (see start-blank.ts) instead of filled with the first example. */
  startBlank?: boolean;
  validate?: (values: Record<string, unknown>) => { ok: true; value: any } | { ok: false; errors: Record<string, string> };
  run: (value: any, ctx: RunContext) => Promise<any> | any;
  present?: (output: any) => ResultView;
  /** Optional: the result as the person types, with no run (no file made). Null while the form is incomplete. */
  livePreview?: (inputs: Record<string, any>) => ResultView | null;
  /** Optional: what the result will be before the person presses the button (for example a file size). */
  estimate?: (inputs: Record<string, any>, ctx?: any) => Promise<{ text: string; [key: string]: any } | null>;
  [key: string]: any;
}

export interface ToolDefinitionInput<I = any, O = any> {
  id: string;
  slug?: string;
  title: string;
  summary?: string;
  description?: string;
  category?: string;
  categoryId?: string;
  domain?: string;
  status?: ToolStatus;
  needs?: Array<'text' | 'file' | 'camera' | 'microphone' | 'network' | 'gpu'>;
  inputs?: FieldSpec[];
  parameters?: FieldSpec[] | any[];
  examples?: ToolExample<any>[];
  validate?: (values: Record<string, unknown>) => { ok: true; value: any } | { ok: false; errors: Record<string, string> };
  run?: (value: any, ctx?: RunContext) => Promise<any> | any;
  execute?: (value: any, ctx?: RunContext) => Promise<any> | any;
  present?: (output: any) => ResultView | any;
  [key: string]: any;
}

export const FILE_REQUIRED_SLUGS = new Set([
  'image-compressor', 'image-resizer', 'image-cropper', 'image-flipper-rotator',
  'image-color-picker', 'jpg-png-converter', 'webp-to-jpg-png-svg-converter',
  'png-svg-converter', 'bulk-image-format-converter', 'gif-maker-from-images',
  'image-watermark-eraser', 'gps-photo-stamper', 'linkedin-profile-frame-editor',
  'avif-to-jpg-png-converter', 'heic-to-jpg-png-converter',
  'pdf-compressor', 'pdf-page-reorder-duplicate', 'pdf-editor',
  'images-png-heic-to-pdf-converter', 'pdf-to-plain-text-converter', 'pdf-to-markdown-converter',
  'pdf-image-extractor', 'pdf-to-powerpoint-converter', 'pdf-to-jpg-converter',
  'pdf-to-png-converter', 'pdf-splitter',
  'pdf-rotate-pages', 'pdf-delete-pages', 'zip-archive-extractor'
]);

/**
 * Formats any ResultView into a clean, human-friendly plain-English document
 * (NEVER raw JSON) for Copy to Clipboard and Download!
 */
export function formatResultViewAsHumanText(view: ResultView, toolTitle = 'Banao Buzz Utility'): string {
  const hasDetails = Array.isArray(view.details) && view.details.length > 0;
  const hasTable = Boolean(view.table && Array.isArray(view.table.headers) && Array.isArray(view.table.rows) && view.table.rows.length > 0);
  const hasTextResult = typeof view.textResult === 'string' && view.textResult.trim().length > 0;

  // If view has ONLY textResult and no details/table/headline, return textResult directly
  if (!hasDetails && !hasTable && !view.headline && hasTextResult) {
    return view.textResult!;
  }

  const lines: string[] = [];
  if (toolTitle) {
    lines.push(`${toolTitle.toUpperCase()}`);
    lines.push('='.repeat(Math.min(60, toolTitle.length + 4)));
  }
  if (view.headline) {
    lines.push(view.headline);
  }
  if (view.subheadline) {
    lines.push(view.subheadline);
  }

  if (hasDetails) {
    lines.push('');
    for (const item of view.details!) {
      lines.push(`• ${item.label}: ${item.value}`);
    }
  }

  if (hasTable) {
    lines.push('');
    lines.push(view.table!.headers.join(' | '));
    lines.push(view.table!.headers.map(() => '---').join(' | '));
    for (const row of view.table!.rows) {
      lines.push(row.map(cell => String(cell ?? '')).join(' | '));
    }
  }

  if (hasTextResult) {
    lines.push('');
    lines.push(view.textResult!);
  }

  return lines.join('\n').trim();
}

export function normalizeToResultView(raw: any, toolTitle = ''): ResultView {
  if (!raw || typeof raw !== 'object') {
    const str = String(raw ?? 'Done');
    return {
      headline: str,
      textResult: str,
      copyText: str
    };
  }

  const view: ResultView = { ...raw };

  // Engines often use plain business fields named `table`, `preview` or `details`.
  // Those must never masquerade as ResultView rendering blocks.
  if (view.table && (!Array.isArray((view.table as any).headers) || !Array.isArray((view.table as any).rows))) {
    delete (view as any).table;
  }
  if (view.preview && typeof view.preview !== 'object') {
    delete (view as any).preview;
  }
  if (view.details && !Array.isArray(view.details)) {
    delete (view as any).details;
  }
  if (view.download && typeof view.download !== 'object') {
    delete (view as any).download;
  }

  // 1. Ensure headline exists
  if (!view.headline) {
    view.headline = raw.title || raw.summary || 'Result Ready';
  }

  // Preserve backwards compatibility properties
  if (raw.data && view.data === undefined) {
    view.data = raw.data;
  }
  if (raw.files && view.files === undefined) {
    view.files = raw.files;
  }
  if (raw.content && view.content === undefined) {
    view.content = raw.content;
  }

  // 2. Normalize text content -> textResult
  const primaryTextCandidate =
    raw.textResult ?? raw.content ?? raw.text ?? raw.outputCsv ?? raw.outputSql ??
    raw.outputSchema ?? raw.mdTable ?? raw.asciiTable ?? raw.filteredLogs ??
    raw.code ?? raw.compose ?? raw.resultText ?? raw.commitMessage ?? raw.gitignore ??
    raw.manifest ?? raw.minified ?? raw.svg ?? raw.css ?? raw.cssRule ?? raw.clampCss ??
    raw.vcard ?? raw.html ?? raw.yaml ?? raw.conf ?? raw.unit ?? raw.md ?? raw.tos ??
    raw.notice ?? raw.statement ?? raw.diff ?? raw.result ?? raw.policy ?? raw.ndaText ??
    raw.changelogMd ?? raw.tableStr ?? raw.tsv ?? raw.shiftedText ?? raw.prose ??
    raw.apa ?? raw.component ?? raw.snippet ?? raw.scaledText ?? raw.settlementsText ??
    raw.formattedText ?? raw.keysText ?? raw.tagsText ?? raw.prTemplate ?? raw.headers ??
    (typeof raw.output === 'string' ? raw.output : undefined);

  if (!view.textResult && typeof primaryTextCandidate === 'string' && primaryTextCandidate.trim().length > 0) {
    view.textResult = primaryTextCandidate;
  }

  if (!view.textResult && typeof view.copyText === 'string' && (view.copyText.includes(' ') || view.copyText.includes('\n'))) {
    view.textResult = view.copyText;
    // This text is only the tool's one-line caption, not content the tool produced: callers that collect
    // "results" (the Studio Tray) can tell the two apart.
    view.textIsCaption = true;
  }

  if (typeof raw.svg === 'string' && raw.svg.trim().startsWith('<svg') && !view.preview) {
    view.preview = { type: 'svg', svgContent: raw.svg };
  }

  // 3. Normalize data / stats / breakdown -> human-friendly details[] cards
  if (!Array.isArray(view.details) || view.details.length === 0) {
    if (Array.isArray(raw.stats)) {
      view.details = raw.stats.map((s: any) => ({ label: String(s.label), value: String(s.value) }));
    } else if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) {
      view.details = Object.entries(raw.data)
        .filter(([_, v]) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
        .map(([k, v]) => ({
          label: k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
          value: typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)
        }));
    } else if (Array.isArray(raw.breakdown)) {
      view.details = raw.breakdown.map((b: string, i: number) => ({ label: `Detail ${i + 1}`, value: b }));
    }
  }

  // Independently check breakdown for step-by-step text result (e.g. expanded-suite-d tools)
  if (Array.isArray(raw.breakdown) && raw.breakdown.length > 0 && !view.textResult) {
    view.textResult = raw.breakdown.map((b: string) => `• ${b}`).join('\n');
  }

  // 4. Normalize files[] -> download & visual preview
  if (Array.isArray(raw.files) && raw.files.length > 0) {
    const firstFile = raw.files[0];
    const fileUrl = firstFile.dataUrl || firstFile.content || raw.dataUrl;
    if (fileUrl && !view.download) {
      view.download = {
        filename: firstFile.name || 'download-output',
        mimeType: firstFile.mimeType || 'application/octet-stream',
        content: fileUrl
      };
    }
    if (fileUrl && !view.preview) {
      const mime = String(firstFile.mimeType || '');
      if (mime.startsWith('image/')) {
        view.preview = { type: 'image', dataUrl: fileUrl };
      } else if (mime === 'application/pdf') {
        view.preview = { type: 'pdf', dataUrl: fileUrl };
      } else if (mime.startsWith('audio/')) {
        view.preview = { type: 'audio', dataUrl: fileUrl };
      }
    }
  } else if (raw.dataUrl && !view.preview) {
    if (String(raw.dataUrl).startsWith('data:application/pdf')) {
      view.preview = { type: 'pdf', dataUrl: raw.dataUrl };
    } else if (String(raw.dataUrl).startsWith('data:image/')) {
      view.preview = { type: 'image', dataUrl: raw.dataUrl };
    }
  }

  // 5. Normalize specialized custom viewers (YouTube, Color Palette, Invoice, etc.)
  if (raw.thumbnails && raw.videoId) {
    view.customViewer = 'youtube';
    view.customData = {
      videoId: raw.videoId,
      url: raw.url || `https://www.youtube.com/watch?v=${raw.videoId}`,
      recommendedUrl: raw.thumbnails.maxres || raw.thumbnails.high || raw.thumbnails.hq,
      thumbnails: {
        maxres: raw.thumbnails.maxres,
        standard: raw.thumbnails.standard || raw.thumbnails.hq,
        high: raw.thumbnails.high || raw.thumbnails.hq,
        medium: raw.thumbnails.medium || raw.thumbnails.mq,
        default: raw.thumbnails.default || raw.thumbnails.mq
      },
      resolutions: [
        { label: 'Max Resolution (HD 1080p/720p)', quality: 'HD', dimensions: '1280 × 720', url: raw.thumbnails.maxres },
        { label: 'High Quality (HQ 480p)', quality: 'HQ', dimensions: '480 × 360', url: raw.thumbnails.high || raw.thumbnails.hq },
        { label: 'Medium Quality (MQ 360p)', quality: 'MQ', dimensions: '320 × 180', url: raw.thumbnails.medium || raw.thumbnails.mq }
      ]
    };
  } else if (raw.analogous && raw.complementary && raw.hex) {
    view.customViewer = 'color-palette';
    view.customData = raw;
  }

  // 6. Ensure copyText is ALWAYS human-readable text (NEVER raw JSON!)
  if (!view.copyText) {
    if (Array.isArray(raw.actions)) {
      const copyAct = raw.actions.find((a: any) => a.copyContent);
      if (copyAct) view.copyText = copyAct.copyContent;
    }
    if (!view.copyText) {
      view.copyText = formatResultViewAsHumanText(view, toolTitle);
    }
  }

  return view;
}

export function defineTool<I = ToolInputValues, O = any>(def: ToolDefinitionInput<I, O>): ToolDefinition<I, O> {
  const result: any = { ...def };
  if (!result.slug) result.slug = result.id;
  if (!result.summary && result.description) result.summary = result.description;
  if (!result.inputs && result.parameters) result.inputs = result.parameters;
  if (!result.inputs) result.inputs = [];
  if (!result.run && result.execute) result.run = result.execute;
  if (!result.examples) result.examples = [];

  // Auto-inject file upload input if tool needs files but forgot type: 'file'
  const hasFileField = result.inputs.some((f: FieldSpec) => f.type === 'file');
  const needsFile = (Array.isArray(result.needs) && result.needs.includes('file')) || FILE_REQUIRED_SLUGS.has(result.slug);
  if (needsFile && !hasFileField) {
    const isPdf = result.slug.includes('pdf');
    const isZip = result.slug.includes('zip');
    const accept = isPdf
      ? 'application/pdf,.pdf'
      : isZip
      ? 'application/zip,.zip'
      : 'image/*,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif,.heic';
    result.inputs = [
      {
        id: 'file',
        label: isPdf ? 'Upload PDF Document' : isZip ? 'Upload ZIP Archive' : 'Upload Image / Photo',
        type: 'file',
        accept,
        required: false,
        help: 'Select or drop a file from your device (processed 100% locally in browser memory).'
      },
      ...result.inputs
    ];
  }

  const userPresent = result.present;
  result.present = (output: any) => {
    const presented = typeof userPresent === 'function' ? userPresent(output) : output;
    return normalizeToResultView(
      { ...(typeof output === 'object' ? output : {}), ...(typeof presented === 'object' ? presented : {}) },
      result.title
    );
  };

  return result as ToolDefinition<I, O>;
}
