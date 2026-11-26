/**
 * PDF Editor (engine side). The editing screen in the web app is a canvas that builds a list of "elements" (text,
 * highlights, pictures, signatures, watermarks, black-out boxes) and saves with the same code used here. This definition
 * is the headless way in: a PDF plus that list as JSON, and the edited PDF comes out. Black-out boxes need the page turned
 * into a picture, which only the browser screen can do, so they are refused here instead of being faked.
 */
import { defineTool, ToolUserError } from '../../core/define-tool';
import { applyEdits, ExportError } from '../../pdf-editor/export';
import type { EditorElement } from '../../pdf-editor/types';

function toBytes(file: any): Uint8Array | null {
  if (!file) return null;
  if (file instanceof Uint8Array) return file;
  if (file instanceof ArrayBuffer) return new Uint8Array(file);
  const raw = file.bytes ?? file.data;
  if (raw instanceof Uint8Array) return raw;
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  return null;
}

function toDataUrl(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return `data:application/pdf;base64,${Buffer.from(bytes).toString('base64')}`;
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) binary += String.fromCharCode(bytes[i]);
  return `data:application/pdf;base64,${btoa(binary)}`;
}

export const pdfEditorTool = defineTool({
  id: 'pdf-editor',
  slug: 'pdf-editor',
  title: 'PDF Editor: Sign, Highlight, Watermark & Black Out',
  summary: 'Open a PDF and edit it on a canvas: add text, highlights, your signature, a logo or a watermark, and black out private details. Drag, resize and set opacity. Nothing leaves your device.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'edits',
      label: 'Edits (advanced: the list the editor builds, as JSON)',
      type: 'textarea',
      defaultValue: '[]',
      placeholder: '[]'
    }
  ],
  examples: [{ label: 'No edits (re-saves the PDF unchanged)', values: { edits: '[]' } }],
  async run(inputs, ctx) {
    const bytes = toBytes(ctx?.files?.[0]) ?? toBytes((inputs as any)?.__uploadedFiles?.[0]) ?? toBytes((inputs as any)?.file);
    if (!bytes) throw new ToolUserError('Add a PDF first', 'There is no PDF to edit yet.', 'Choose a PDF file, then run the tool again.');

    let elements: EditorElement[];
    try {
      const parsed = JSON.parse(String((inputs as any)?.edits || '[]'));
      if (!Array.isArray(parsed)) throw new Error('not a list');
      elements = parsed as EditorElement[];
    } catch {
      throw new ToolUserError('The edits are not valid', 'The edits must be a JSON list.', 'Use the editor screen to build them, or paste a list like [].');
    }

    let out: Uint8Array;
    try {
      out = await applyEdits(bytes, elements);
    } catch (e) {
      if (e instanceof ExportError) throw new ToolUserError('Open the editor to do this', e.message, 'Use the PDF Editor page in your browser.');
      throw new ToolUserError('Could not edit this PDF', (e as Error)?.message || 'The file could not be read.', 'Check that it is a valid PDF without a password.');
    }
    const dataUrl = toDataUrl(out);
    return {
      type: 'document',
      title: 'PDF edited',
      headline: `Applied ${elements.length} edit${elements.length === 1 ? '' : 's'} to your PDF`,
      badge: { label: 'PDF', color: 'blue' },
      data: { edits: elements.length },
      files: [{ name: 'edited.pdf', sizeBytes: out.length, mimeType: 'application/pdf', dataUrl }],
      actions: [{ label: 'Download edited PDF', primary: true, download: 'edited.pdf' }]
    };
  }
});
