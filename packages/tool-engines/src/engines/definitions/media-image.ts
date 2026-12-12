/**
 * Client-Side Canvas Image Operations (Section 2.5-2.7 & Phase 2)
 * Real image compression, resizing, and rotation using HTML5 Canvas in the browser.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { processImageInBrowser } from '../../core/image-canvas-helper';
import { compressManyImages, pickedImagesOf } from './image-rebuilt-tools';

export const imageCompressorTool = defineTool({
  id: 'image-compressor',
  slug: 'image-compressor',
  title: 'Image Compressor (Lossless & Lossy)',
  summary: 'Compress PNG, JPEG, and WebP images directly in your browser with real byte savings and instant comparison.',
  category: 'Image & Creative Design',
  categoryId: 'image-creative-design',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'file',
      label: 'Upload Images',
      type: 'file',
      accept: 'image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif',
      multiple: true,
      required: false,
      help: 'Add one picture or many. Several come back together in one ZIP.'
    },
    {
      id: 'quality',
      label: 'Compression Quality (10% to 100%)',
      type: 'number',
      defaultValue: 75,
      min: 10,
      max: 100,
      step: 5,
      required: true,
      inputMode: 'numeric',
      help: 'Lower quality produces smaller file sizes; 75-80% is optimal for web'
    },
    {
      id: 'format',
      label: 'Target Image Format',
      type: 'select',
      defaultValue: 'image/jpeg',
      options: [
        { label: 'JPEG (.jpg)', value: 'image/jpeg' },
        { label: 'WebP (.webp - Highest Compression)', value: 'image/webp' }
      ]
    }
  ],
  examples: [
    { label: 'Best quality (92%)', values: { quality: 92, format: 'image/webp' } },
    { label: 'Recommended (75%)', values: { quality: 75, format: 'image/webp' } },
    { label: 'Smallest file (50%)', values: { quality: 50, format: 'image/webp' } }
  ],
  async run(inputs, ctx) {
    const quality = Math.max(0.1, Math.min(1.0, (Number(inputs.quality) || 75) / 100));
    const mime = String(inputs.format || 'image/jpeg');

    const many = pickedImagesOf(inputs, ctx);
    if (many.length > 1) return compressManyImages(many, mime, quality, ctx);

    const file = ctx?.files?.[0] || (Array.isArray(inputs.file) ? inputs.file[0] : inputs.file);
    const hasFile = Boolean(
      file && (
        typeof file === 'string'
          ? file.length > 0
          : (file.bytes?.byteLength || file.size)
      )
    );

    // Never invent byte counts: without a real upload, tell the user what to do.
    if (!hasFile) {
      return {
        noFile: true,
        originalSizeBytes: 0,
        compressedSizeBytes: 0,
        savedBytes: 0,
        savedPercent: 0,
        qualityPercent: Math.round(quality * 100),
        format: mime === 'image/webp' ? 'WebP' : 'JPEG',
        preview: undefined,
        download: undefined
      };
    }

    const originalBytes = typeof file === 'string'
      ? Math.floor(((file.split(',')[1] || '').length * 3) / 4)
      : Number(file.size || file.bytes?.byteLength || 0);

    const processed = await processImageInBrowser(
      file,
      (canvas, ctx2d, img) => {
        canvas.width = img.naturalWidth || img.width || 800;
        canvas.height = img.naturalHeight || img.height || 600;
        ctx2d.drawImage(img, 0, 0);
      },
      { mime, quality }
    );

    const recompressedBytes = processed.byteLength || originalBytes;
    // If re-encoding makes the file bigger (small or already-optimised images), hand back the original untouched.
    const originalUrl: string | null = typeof file === 'string' ? file : typeof file?.dataUrl === 'string' ? file.dataUrl : null;
    const keptOriginal = originalBytes > 0 && recompressedBytes >= originalBytes && originalUrl !== null;
    const compressedBytes = keptOriginal ? originalBytes : recompressedBytes;
    const savedBytes = Math.max(0, originalBytes - compressedBytes);
    // A zero-byte source has no meaningful percentage; never show NaN%.
    const savedPercent = originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 100) : 0;
    const ext = mime === 'image/webp' ? 'webp' : 'jpg';
    const filename = keptOriginal ? (typeof file?.name === 'string' && file.name ? file.name : 'original-image') : `compressed-image.${ext}`;
    const outMime = keptOriginal ? (originalUrl!.slice(5, originalUrl!.indexOf(';')) || mime) : mime;

    return {
      noFile: false,
      originalSizeBytes: originalBytes,
      compressedSizeBytes: compressedBytes,
      savedBytes,
      savedPercent,
      qualityPercent: Math.round(quality * 100),
      format: mime === 'image/webp' ? 'WebP' : 'JPEG',
      keptOriginal,
      recompressedBytes,
      originalPreview: typeof file?.dataUrl === 'string' ? file.dataUrl : null,
      preview: { type: 'image', dataUrl: keptOriginal ? originalUrl! : processed.dataUrl },
      download: {
        filename,
        mimeType: outMime,
        content: keptOriginal ? originalUrl! : processed.dataUrl
      }
    };
  },
  /** What the compression will come to, before the person presses the button. Null when there is no file. */
  async estimate(inputs: Record<string, any>, ctx?: any) {
    if (pickedImagesOf(inputs, ctx).length > 1) return null;
    const file = ctx?.files?.[0] || inputs.file;
    if (!file) return null;
    const out = await imageCompressorTool.run(inputs, ctx);
    if (out.noFile) return null;
    const kbOf = (b: number) => `${(b / 1024).toFixed(1)} KB`;
    if (out.keptOriginal) {
      return {
        originalSizeBytes: out.originalSizeBytes,
        estimatedBytes: out.originalSizeBytes,
        savedPercent: 0,
        text: `Already as small as it can get (${kbOf(out.originalSizeBytes)})`
      };
    }
    return {
      originalSizeBytes: out.originalSizeBytes,
      estimatedBytes: out.compressedSizeBytes,
      savedPercent: out.savedPercent,
      text: `Estimated ${kbOf(out.compressedSizeBytes)} after compression, ${out.savedPercent}% smaller`
    };
  },
  present(output) {
    if (output.batch) return output.view;
    if (output.noFile || !output.originalSizeBytes) {
      return {
        headline: 'Upload an image to compress it',
        subheadline: `Your image stays on this device. Selected output: ${output.format} at ${output.qualityPercent}% quality.`,
        details: [
          { label: 'Output Format', value: output.format },
          { label: 'Compression Quality', value: `${output.qualityPercent}%` },
          { label: 'Processing', value: '100% On Device' }
        ],
        copyText: `Image compressor ready: ${output.format} at ${output.qualityPercent}% quality. Upload an image to see real byte savings.`
      };
    }

    const origKb = (output.originalSizeBytes / 1024).toFixed(1);
    const compKb = (output.compressedSizeBytes / 1024).toFixed(1);
    const savedKb = (output.savedBytes / 1024).toFixed(1);

    if (output.keptOriginal) {
      const triedKb = (output.recompressedBytes / 1024).toFixed(1);
      return {
        headline: 'Already as small as it can get',
        subheadline: `Re-encoding at ${output.qualityPercent}% quality would make this image bigger (${triedKb} KB vs ${origKb} KB), so your original is kept.`,
        badge: 'No change',
        preview: output.preview,
        download: output.download,
        details: [
          { label: 'Original Size', value: `${origKb} KB` },
          { label: 'Compressed Size', value: `${origKb} KB (unchanged: re-encoding would have made it bigger)` }
        ],
        copyText: `Image is already optimised at ${origKb} KB; no smaller version was possible.`
      };
    }

    return {
      headline: `Reduced by ${output.savedPercent}% (${origKb} KB → ${compKb} KB)`,
      subheadline: `Saved ${savedKb} KB with ${output.qualityPercent}% quality in ${output.format} format.`,
      badge: `-${output.savedPercent}%`,
      // the before and after pictures side by side (see CompareViewer)
      customViewer: 'compare',
      customData: {
        before: { label: 'Original', dataUrl: output.originalPreview ?? null, bytes: output.originalSizeBytes },
        after: { label: 'Compressed', dataUrl: output.preview?.dataUrl ?? null, bytes: output.compressedSizeBytes, format: output.format },
        savedPercent: output.savedPercent,
        qualityPercent: output.qualityPercent
      },
      preview: output.preview,
      download: output.download,
      details: [
        { label: 'Original Size', value: `${origKb} KB` },
        { label: 'Compressed Size', value: `${compKb} KB` },
        { label: 'Space Saved', value: `${savedKb} KB (${output.savedPercent}%)` },
        { label: 'Output Format', value: output.format }
      ],
      copyText: `Compressed image from ${origKb} KB to ${compKb} KB (${output.savedPercent}% saved)`
    };
  }
});

export const imageResizerTool = defineTool({
  id: 'image-resizer',
  slug: 'image-resizer',
  title: 'Image Resizer (Pixel & Percentage)',
  summary: 'Resize image dimensions cleanly with bilinear interpolation directly in local browser memory.',
  category: 'Image & Creative Design',
  categoryId: 'image-creative-design',
  status: 'ready',
  needs: ['file'],
  inputs: [
    {
      id: 'width',
      label: 'Target Width (Pixels)',
      type: 'number',
      defaultValue: 1200,
      min: 10,
      max: 10000,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'height',
      label: 'Target Height (Pixels)',
      type: 'number',
      defaultValue: 800,
      min: 10,
      max: 10000,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'maintainAspect',
      label: 'Maintain Aspect Ratio',
      type: 'checkbox',
      defaultValue: true
    }
  ],
  examples: [
    { label: 'Full HD 1920x1080', values: { width: 1920, height: 1080, maintainAspect: true } },
    { label: 'Instagram Square 1080x1080', values: { width: 1080, height: 1080, maintainAspect: false } }
  ],
  async run(inputs, ctx) {
    const w = Math.max(10, Number(inputs.width) || 1200);
    const h = Math.max(10, Number(inputs.height) || 800);
    const maintain = Boolean(inputs.maintainAspect);

    const file = ctx?.files?.[0] || inputs.file;
    let srcW = 0;
    let srcH = 0;
    const processed = await processImageInBrowser(
      file,
      (canvas, ctx2d, img) => {
        srcW = img.naturalWidth || 0;
        srcH = img.naturalHeight || 0;
        let drawW = w;
        let drawH = h;
        if (maintain && img.naturalWidth && img.naturalHeight) {
          const ratio = img.naturalWidth / img.naturalHeight;
          if (w / h > ratio) {
            drawW = Math.round(h * ratio);
          } else {
            drawH = Math.round(w / ratio);
          }
        }
        canvas.width = drawW;
        canvas.height = drawH;
        ctx2d.drawImage(img, 0, 0, drawW, drawH);
      },
      { mime: 'image/jpeg', quality: 0.9 }
    );

    const finalW = file ? (processed.width || w) : w;
    const finalH = file ? (processed.height || h) : h;
    const filename = `resized-${finalW}x${finalH}.jpg`;

    return {
      targetWidth: finalW,
      targetHeight: finalH,
      maintainAspectRatio: maintain,
      aspectRatio: `${(finalW / finalH).toFixed(2)}:1`,
      // the original picture and sizes, so the result can show before and after
      originalPreview: typeof file?.dataUrl === 'string' ? file.dataUrl : null,
      originalBytes: Number(file?.size || file?.bytes?.byteLength || 0),
      originalWidth: srcW,
      originalHeight: srcH,
      resizedBytes: Math.floor(((processed.dataUrl.split(',')[1] || '').length * 3) / 4),
      preview: { type: 'image', dataUrl: processed.dataUrl },
      download: {
        filename,
        mimeType: 'image/jpeg',
        content: processed.dataUrl
      },
      files: [
        {
          name: filename,
          mimeType: 'image/jpeg',
          dataUrl: processed.dataUrl
        }
      ]
    };
  },
  present(output) {
    return {
      headline: `Resized to ${output.targetWidth} x ${output.targetHeight} px`,
      // before and after side by side (see CompareViewer); a resize saves no bytes, so it says what changed instead
      ...(output.originalPreview ? {
        customViewer: 'compare',
        customData: {
          before: { label: 'Original', dataUrl: output.originalPreview, bytes: null, caption: output.originalWidth ? `${output.originalWidth} × ${output.originalHeight} px` : 'Size unknown' },
          after: { label: 'Resized', dataUrl: output.preview?.dataUrl ?? null, bytes: null, caption: `${output.targetWidth} × ${output.targetHeight} px` },
          savedPercent: null,
          summaryText: `Resized to ${output.targetWidth} × ${output.targetHeight} px${output.maintainAspectRatio ? ' (aspect ratio kept)' : ' (stretched to the size you chose)'}`
        }
      } : {}),
      subheadline: `Aspect ratio ${output.aspectRatio} • ${output.maintainAspectRatio ? 'Aspect ratio preserved' : 'Custom stretched'}`,
      badge: `${output.targetWidth}x${output.targetHeight}`,
      preview: output.preview,
      download: output.download,
      details: [
        { label: 'Target Width', value: `${output.targetWidth} px` },
        { label: 'Target Height', value: `${output.targetHeight} px` },
        { label: 'Aspect Ratio', value: output.aspectRatio }
      ],
      copyText: `Resized image to ${output.targetWidth}x${output.targetHeight}px`
    };
  }
});
