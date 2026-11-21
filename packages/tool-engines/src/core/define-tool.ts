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
  | 'date'
  | 'color'
  | 'slider';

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
  inputMode?: 'numeric' | 'decimal' | 'text' | 'tel' | 'url' | 'email';
  accept?: string;                        // for file inputs, e.g. "application/pdf", "image/*"
  maxFileSizeMb?: number;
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
  validate?: (values: Record<string, unknown>) => { ok: true; value: any } | { ok: false; errors: Record<string, string> };
  run: (value: any, ctx: RunContext) => Promise<any> | any;
  present?: (output: any) => ResultView;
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

export function defineTool<I = ToolInputValues, O = any>(def: ToolDefinitionInput<I, O>): ToolDefinition<I, O> {
  const result: any = { ...def };
  if (!result.slug) {
    result.slug = result.id;
  }
  if (!result.summary && result.description) {
    result.summary = result.description;
  }
  if (!result.inputs && result.parameters) {
    result.inputs = result.parameters;
  }
  if (!result.run && result.execute) {
    result.run = result.execute;
  }
  if (!result.examples) {
    result.examples = [];
  }
  if (!result.present) {
    result.present = (output: any) => {
      if (output && typeof output === 'object') {
        if (!output.details && Array.isArray(output.stats)) {
          output.details = output.stats;
        }
        if (!output.details && Array.isArray(output.breakdown)) {
          output.details = output.breakdown.map((b: string, i: number) => ({ label: `Item ${i + 1}`, value: b }));
        }
      }
      return output;
    };
  }
  return result as ToolDefinition<I, O>;
}
