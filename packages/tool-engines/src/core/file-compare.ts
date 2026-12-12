/**
 * Before and after for the file tools that change a file. Image results compare the two pictures; PDF results compare
 * the sizes. Built from the files the person gave and the file the tool made, so it cannot drift from the real result.
 * A tool that already has its own comparison keeps it.
 */

import { formatFileSize } from './file-layer';

export const COMPARED_FILE_TOOLS = new Set([
  'jpg-png-converter', 'webp-to-jpg-png-svg-converter', 'png-svg-converter', 'avif-to-jpg-png-converter',
  'heic-to-jpg-png-converter', 'bulk-image-format-converter', 'image-cropper', 'image-flipper-rotator',
  'pdf-merger', 'pdf-compressor', 'pdf-splitter', 'pdf-rotate-pages', 'pdf-delete-pages', 'pdf-page-reorder-duplicate'
]);

const bytesOf = (file: any): number => (typeof file?.size === 'number' && file.size > 0 ? file.size : (file?.bytes?.byteLength ?? 0));

/** The size of the file inside a data address (the base64 part is about three quarters of its length). */
export function dataUrlBytes(url: unknown): number {
  if (typeof url !== 'string') return 0;
  const comma = url.indexOf(',');
  if (comma < 0) return 0;
  const body = url.slice(comma + 1);
  if (url.slice(0, comma).endsWith(';base64')) {
    const padding = (body.match(/=+$/) || [''])[0].length;
    return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
  }
  return body.length;
}

const kb = formatFileSize;

/** Adds a before-and-after comparison to a result, when it is a file tool that changed a file. */
export function addFileComparison(view: any, slug: string, files: any[] | undefined): any {
  if (!view || typeof view !== 'object' || view.customViewer || !COMPARED_FILE_TOOLS.has(slug)) return view;
  const list = Array.isArray(files) ? files : [];
  // Many images in one go have their own per-file table; a before/after of just the first would hide it.
  if (slug === 'bulk-image-format-converter' && list.length > 1) return view;
  const beforeBytes = list.reduce((sum, file) => sum + bytesOf(file), 0);
  if (list.length === 0 || beforeBytes <= 0) return view;

  const isImage = view.preview?.type === 'image' && typeof view.preview.dataUrl === 'string';
  const afterBytes = dataUrlBytes(isImage ? view.preview.dataUrl : view.download?.content);
  if (!afterBytes) return view;

  const bigger = afterBytes >= beforeBytes;
  const first = list[0];
  return {
    ...view,
    customViewer: 'compare',
    customData: {
      before: {
        label: 'Original',
        dataUrl: isImage && typeof first?.dataUrl === 'string' ? first.dataUrl : null,
        bytes: beforeBytes
      },
      after: {
        label: 'Result',
        dataUrl: isImage ? view.preview.dataUrl : null,
        bytes: afterBytes
      },
      savedPercent: bigger ? null : Math.round(((beforeBytes - afterBytes) / beforeBytes) * 100),
      summaryText: afterBytes > beforeBytes
        ? `The new file is bigger: ${kb(beforeBytes)} → ${kb(afterBytes)}`
        : afterBytes === beforeBytes
          ? `No change in size: ${kb(beforeBytes)} (the file was already as small as it gets)`
          : `Made smaller: ${kb(beforeBytes)} → ${kb(afterBytes)}`
    }
  };
}
