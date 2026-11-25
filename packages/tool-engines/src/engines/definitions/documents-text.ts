/**
 * Document & Text Tools (Section 3.1 & 3.3)
 * Real client-side multi-file PDF merger via pdf-lib and pure text case transformations.
 */

import { defineTool, ToolUserError } from '../../core/define-tool';
import { mergePdfBuffers } from '../pdf';
import { convertCases } from '../../core/archetypes';

// 15. Real PDF Merger
export const pdfMergerTool = defineTool({
  id: 'pdf-merger',
  slug: 'pdf-merger',
  title: 'PDF Merger',
  summary: 'Combine multiple PDF files into one clean document directly in browser memory.',
  category: 'PDF & Documents',
  categoryId: 'pdf-documents',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'files',
      label: 'Upload PDF Files',
      type: 'file',
      accept: 'application/pdf',
      multiple: true,
      required: false,
      help: 'Add 2 or more PDFs. They are merged in the order shown; use the arrows to change it.'
    }
  ],
  examples: [],
  async run(inputs, ctx) {
    const anyInputs = inputs as any;
    let buffers: Uint8Array[] = [];

    if (Array.isArray(anyInputs.files)) {
      buffers = anyInputs.files.map((f: any) => {
        if (f instanceof Uint8Array) return f;
        if (f?.bytes instanceof Uint8Array) return f.bytes;
        if (f?.data instanceof Uint8Array) return f.data;
        if (f?.buffer instanceof ArrayBuffer) return new Uint8Array(f.buffer);
        return new Uint8Array(0);
      }).filter((b: Uint8Array) => b.length > 0);
    } else if (anyInputs.files instanceof Uint8Array) {
      buffers = [anyInputs.files];
    } else if (anyInputs.input && typeof anyInputs.input === 'string' && anyInputs.input.startsWith('data:application/pdf;base64,')) {
      // Handle base64 input
      const b64 = anyInputs.input.replace('data:application/pdf;base64,', '');
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      buffers = [bytes];
    }

    // The upload context is the canonical source for files; fall back to it when
    // the field value has not been mirrored into inputs yet.
    if (buffers.length === 0 && Array.isArray(ctx?.files) && ctx.files.length > 0) {
      buffers = ctx.files
        .map((f: any) => (f?.bytes instanceof Uint8Array ? f.bytes : f?.data instanceof Uint8Array ? f.data : null))
        .filter((b: Uint8Array | null): b is Uint8Array => Boolean(b && b.length > 0));
    }

    ctx?.onProgress?.(25, 'Reading PDF pages in local RAM...');

    if (buffers.length < 2) {
      throw new ToolUserError(
        buffers.length === 0 ? 'Add your PDFs' : 'Add one more PDF',
        buffers.length === 0 ? 'Choose the PDF files you want to merge.' : 'Merging needs at least two PDF files, and you have added one.',
        'Use "Add more files" in the upload box to add another PDF. Nothing is uploaded anywhere.',
        'files'
      );
    }

    ctx?.onProgress?.(70, 'Merging documents...');
    const mergedBytes = await mergePdfBuffers(buffers);
    ctx?.onProgress?.(100, 'Complete');

    // Encode to data URL
    let binary = '';
    const len = mergedBytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(mergedBytes[i]);
    }
    const dataUrl = `data:application/pdf;base64,${btoa(binary)}`;

    return {
      mergedBytes,
      dataUrl,
      fileCount: buffers.length,
      byteSize: mergedBytes.byteLength
    };
  },
  present(output) {
    const sizeKb = (output.byteSize / 1024).toFixed(1);
    return {
      headline: `Merged PDF Document Ready (${sizeKb} KB)`,
      subheadline: `Successfully merged into a single clean PDF document.`,
      badge: 'pdf-lib In-Browser',
      dataUrl: output.dataUrl,
      download: {
        filename: 'merged-document.pdf',
        content: output.mergedBytes,
        mimeType: 'application/pdf'
      },
      preview: {
        type: 'pdf',
        dataUrl: output.dataUrl
      },
      details: [
        { label: 'File Format', value: 'PDF Document (.pdf)' },
        { label: 'Merged Size', value: `${sizeKb} KB` },
        { label: 'Execution', value: '100% Client-Side RAM' }
      ],
      copyText: 'Merged PDF Document generated via Banao Buzz'
    };
  }
});

// 16. Case Converter
export const caseConverterTool = defineTool({
  id: 'slug-camelcase-snakecase-pascalcase-batch-converter',
  slug: 'slug-camelcase-snakecase-pascalcase-batch-converter',
  title: 'Case Converter (camelCase, snake_case, kebab-case, Title)',
  summary: 'Instantly convert text strings between all major programming and writing casing formats.',
  category: 'Reading, Writing & Text',
  categoryId: 'reading-writing-text',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'textarea',
      defaultValue: 'hello world modern web application',
      required: true,
      placeholder: 'Enter text to transform casing...'
    },
    {
      id: 'targetCase',
      label: 'Target Casing Format',
      type: 'select',
      defaultValue: 'camelCase',
      options: [
        { label: 'camelCase (JavaScript / TypeScript)', value: 'camelCase' },
        { label: 'snake_case (Python / Database)', value: 'snake_case' },
        { label: 'kebab-case (CSS / URLs)', value: 'kebab-case' },
        { label: 'PascalCase (Classes / Components)', value: 'PascalCase' },
        { label: 'Title Case (Headlines / Titles)', value: 'Title Case' },
        { label: 'UPPERCASE (Constant Names)', value: 'UPPERCASE' },
        { label: 'lowercase (Normalized)', value: 'lowercase' }
      ]
    }
  ],
  examples: [
    { label: 'To camelCase', values: { text: 'hello world modern web application', targetCase: 'camelCase' } },
    { label: 'To kebab-case', values: { text: 'User Profile Settings Dashboard', targetCase: 'kebab-case' } },
    { label: 'To snake_case', values: { text: 'first name and last name', targetCase: 'snake_case' } }
  ],
  run(inputs) {
    const text = String(inputs.text || '').trim();
    if (!text) throw new ToolUserError('Empty Text', 'Please enter text to convert.', 'Type some words into the input box.', 'text');
    const targetCase = String(inputs.targetCase || 'camelCase');
    const allCases = convertCases(text);
    let converted = allCases.camelCase;
    if (targetCase === 'snake_case') converted = allCases.snakeCase;
    else if (targetCase === 'kebab-case') converted = allCases.kebabCase;
    else if (targetCase === 'PascalCase') converted = allCases.pascalCase;
    else if (targetCase === 'Title Case') converted = allCases.titleCase;
    else if (targetCase === 'UPPERCASE') converted = allCases.uppercase;
    else if (targetCase === 'lowercase') converted = allCases.lowercase;

    return {
      converted,
      original: text,
      targetCase,
      wordCount: allCases.wordCount,
      allCases
    };
  },
  present(output) {
    return {
      headline: `Converted: ${output.converted}`,
      subheadline: `Transformed from "${output.original.slice(0, 30)}${output.original.length > 30 ? '...' : ''}" to ${output.targetCase}`,
      badge: output.targetCase,
      textResult: output.converted,
      details: [
        { label: 'Format', value: output.targetCase },
        { label: 'Original Word Count', value: output.wordCount },
        { label: 'Character Count', value: output.converted.length }
      ],
      copyText: output.converted
    };
  }
});
