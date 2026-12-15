/**
 * Unified Tool Runner Framework (Section 3.1 & 3.5)
 * Dispatches strictly via explicit ToolDefinition registry map (No substring guessing).
 * Unregistered IDs fail loudly.
 * Produces structured ResultView for human display.
 */

import { resolveDateTokens } from './date-tokens';
import { START_BLANK } from './start-blank';
import { addFileComparison } from './file-compare';
import {
  type ToolDefinition,
  type ResultView,
  ToolUserError,
  type RunContext,
  type FieldSpec
} from './define-tool';
import { sanitizeHtml, sanitizeSvg } from '../sanitize';
import { normalizeCurrency } from '../currency';

export type {
  ToolDefinition,
  ResultView,
  RunContext,
  FieldSpec
};
export { ToolUserError };

export const ENGINES: Record<string, ToolDefinition> = {};

export function registerTool(tool: ToolDefinition, aliases: string[] = []): void {
  if (START_BLANK.has(tool.slug || tool.id)) tool.startBlank = true;
  ENGINES[tool.id] = tool;
  if (tool.slug && tool.slug !== tool.id) {
    ENGINES[tool.slug] = tool;
  }
  for (const alias of aliases) {
    ENGINES[alias] = tool;
  }
}

export function registerTools(tools: ToolDefinition[]): void {
  for (const t of tools) {
    registerTool(t);
  }
}

export function getToolDefinition(idOrSlug: string): ToolDefinition | undefined {
  return ENGINES[idOrSlug];
}

export function validateToolInputs(
  tool: ToolDefinition,
  rawInputs: Record<string, unknown>
): { ok: true; values: Record<string, any> } | { ok: false; errors: Record<string, string>; message: string } {
  const values: Record<string, any> = {};
  const errors: Record<string, string> = {};
  const fields = Array.isArray(tool.inputs) ? tool.inputs : Array.isArray((tool as any).fields) ? (tool as any).fields : [];

  for (const field of fields) {
    let val = rawInputs[field.id];
    if (val === undefined && field.defaultValue !== undefined) {
      val = field.defaultValue;
    }

    if (field.required && (val === undefined || val === null || val === '')) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (field.type === 'number') {
      if (val === '' || val === null || val === undefined) {
        if (field.required) {
          errors[field.id] = `Please enter a valid number for ${field.label}.`;
        } else {
          values[field.id] = field.defaultValue ?? 0;
        }
      } else {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errors[field.id] = `${field.label} must be a valid number.`;
        } else if (field.min !== undefined && num < field.min) {
          errors[field.id] = `${field.label} cannot be less than ${field.min}.`;
        } else if (field.max !== undefined && num > field.max) {
          errors[field.id] = `${field.label} cannot exceed ${field.max}.`;
        } else {
          values[field.id] = num;
        }
      }
    } else if (field.type === 'checkbox' || field.type === 'toggle') {
      values[field.id] = Boolean(val);
    } else {
      values[field.id] = val;
    }

    if (field.validate && values[field.id] !== undefined) {
      const customErr = field.validate(values[field.id]);
      if (customErr) {
        errors[field.id] = customErr;
      }
    }
  }

  // Global currency preference (chosen in the header) applies to every tool,
  // even those without an explicit currency field.
  if (!fields.some((f: FieldSpec) => f.id === 'currency') && rawInputs.currency !== undefined) {
    values.currency = normalizeCurrency(rawInputs.currency);
  }

  // Custom tool-level validation if defined
  if (tool.validate) {
    const res = tool.validate(values);
    if (!res.ok) {
      return { ok: false, errors: res.errors, message: Object.values(res.errors)[0] || 'Validation error' };
    }
    return { ok: true, values: res.value };
  }

  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0];
    return { ok: false, errors, message: firstMsg };
  }

  return { ok: true, values };
}

export async function runToolEngine(
  idOrSlug: string,
  rawInputs: Record<string, unknown>,
  ctx: RunContext = {}
): Promise<{
  success: true;
  resultView: ResultView;
  output?: any;
  rawOutput: any;
  durationMs: number;
} | {
  success: false;
  error: ToolUserError;
  durationMs: number;
}> {
  const startTime = performance.now();
  const tool = getToolDefinition(idOrSlug);
  rawInputs = resolveDateTokens(rawInputs);

  if (!tool) {
    const durationMs = Math.round(performance.now() - startTime);
    return {
      success: false,
      error: new ToolUserError(
        'Unknown Tool Engine',
        `No certified engine registered for tool identifier "${idOrSlug}".`,
        'Verify the tool slug in the active launch catalog.'
      ),
      durationMs
    };
  }

  // Validate inputs
  const validation = validateToolInputs(tool, rawInputs);
  if (!validation.ok) {
    const durationMs = Math.round(performance.now() - startTime);
    return {
      success: false,
      error: new ToolUserError(
        'Check Your Input',
        validation.message,
        'Please review the highlighted fields above and try again.',
        Object.keys(validation.errors)[0]
      ),
      durationMs
    };
  }

  try {
    const output = await tool.run(validation.values, ctx);

    // Give presenters the resolved currency without every engine repeating it.
    if (output && typeof output === 'object' && !Array.isArray(output)) {
      if (output.currency === undefined) {
        output.currency = normalizeCurrency(validation.values.currency);
      }
    }

    // A file tool that changed a file shows before and after (see file-compare.ts).
    const resultView = addFileComparison(typeof tool.present === 'function' ? tool.present(output) : output, tool.slug, ctx.files);

    // Defense in depth: anything the React layer injects as raw markup is cleaned
    // here, so a single engine that forgets to escape user input cannot become XSS.
    if (resultView && typeof resultView === 'object') {
      const view = resultView as any;
      if (view.preview && typeof view.preview === 'object') {
        if (typeof view.preview.svgContent === 'string') {
          view.preview.svgContent = sanitizeSvg(view.preview.svgContent);
        }
        if (typeof view.preview.htmlContent === 'string') {
          view.preview.htmlContent = sanitizeHtml(view.preview.htmlContent);
        }
      }
      if (view.customData && typeof view.customData === 'object') {
        for (const key of ['html', 'htmlSignature', 'svg', 'svgContent', 'htmlContent']) {
          if (typeof view.customData[key] === 'string') {
            view.customData[key] = key.toLowerCase().includes('svg')
              ? sanitizeSvg(view.customData[key])
              : sanitizeHtml(view.customData[key]);
          }
        }
      }
    }
    const durationMs = Math.round(performance.now() - startTime);
    return {
      success: true,
      resultView,
      output,
      rawOutput: output,
      durationMs
    };
  } catch (err: any) {
    const durationMs = Math.round(performance.now() - startTime);
    if (err instanceof ToolUserError) {
      return { success: false, error: err, durationMs };
    }
    return { success: false, error: friendlyRunError(err, Array.isArray(tool.needs) && tool.needs.includes('file')), durationMs };
  }
}

/** A failure the person can act on, in their words: not "Invalid array length" or a parser's message. */
function friendlyRunError(err: any, isFileTool: boolean): ToolUserError {
  const message = String(err?.message || '');
  if (err instanceof RangeError || /allocation failed|out of memory|invalid (typed )?array length|invalid string length|Array buffer allocation/i.test(message)) {
    return new ToolUserError(
      'This file is too big for your device',
      'Your device ran out of memory while working on it. Nothing was uploaded and nothing is lost.',
      'Close other tabs and try again, or split the file into smaller parts and do them one at a time.'
    );
  }
  if (isFileTool && /encrypt|password/i.test(message)) {
    return new ToolUserError('This file is password-protected', 'It cannot be opened without its password.', 'Open it in a PDF viewer, save a copy without the password, then try again.');
  }
  if (isFileTool && /no pdf header|failed to parse|invalid (object|pdf)|unexpected (token|end)|bad xref|corrupt|cannot read properties of undefined/i.test(message)) {
    return new ToolUserError('This file could not be read', 'It is damaged or is not really a PDF.', 'Open it in a PDF viewer to check it, then choose a working copy.');
  }
  return new ToolUserError(
    isFileTool ? 'This file could not be processed' : 'Calculation Error',
    message || 'An unexpected error occurred during processing.',
    isFileTool ? 'Try a different copy of the file.' : 'Please verify your input values and try again.'
  );
}
