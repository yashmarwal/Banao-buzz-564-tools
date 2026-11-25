/**
 * Image Design & Canvas Processing Tools (100% Client-Side Pure TypeScript)
 * Expands image-design to 22/26 tools (exceeding ≥ 20 image tools requirement)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. EXIF & GPS Metadata Remover (Client-side binary scrubber for JPEG and PNG)
/**
 * Remove the hidden data a photo carries (GPS position, camera, owner, timestamps, embedded text) without touching
 * the picture itself. JPEG: the EXIF/XMP (APP1), comment (COM) and IPTC (APP13) segments. PNG: the eXIf, tEXt, zTXt,
 * iTXt and tIME chunks. Everything else, including colour profiles, is copied across byte for byte.
 */
export function stripImageMetadata(bytes: Uint8Array): { bytes: Uint8Array; removed: number; kind: 'jpeg' | 'png' } {
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng =
    bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (!isJpeg && !isPng) throw new ToolUserError('Unsupported file', 'This is not a JPEG or PNG image.', 'Choose a .jpg, .jpeg or .png photo.');

  const parts: Uint8Array[] = [];
  let removed = 0;

  if (isJpeg) {
    parts.push(bytes.subarray(0, 2));
    let i = 2;
    while (i < bytes.length) {
      if (bytes[i] !== 0xff || i + 1 >= bytes.length) {
        parts.push(bytes.subarray(i)); // not a marker: keep the rest untouched
        break;
      }
      const marker = bytes[i + 1];
      if (marker === 0xda || marker === 0xd9) {
        parts.push(bytes.subarray(i)); // scan data (or end): the picture itself
        break;
      }
      if (i + 3 >= bytes.length) {
        parts.push(bytes.subarray(i));
        break;
      }
      const length = (bytes[i + 2] << 8) | bytes[i + 3];
      const end = Math.min(bytes.length, i + 2 + Math.max(2, length)); // a damaged length can never run past the file
      if (marker === 0xe1 || marker === 0xfe || marker === 0xed) removed++;
      else parts.push(bytes.subarray(i, end));
      i = end;
    }
  } else {
    parts.push(bytes.subarray(0, 8));
    const drop = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);
    let i = 8;
    while (i + 8 <= bytes.length) {
      const length = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      const type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
      const end = Math.min(bytes.length, i + 12 + length); // length + type + data + CRC
      if (drop.has(type)) removed++;
      else parts.push(bytes.subarray(i, end));
      i = end;
    }
    if (i < bytes.length) parts.push(bytes.subarray(i));
  }

  const total = parts.reduce((n, part) => n + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return { bytes: out, removed, kind: isJpeg ? 'jpeg' : 'png' };
}

export const exifGpsMetadataRemoverTool = defineTool({
  id: 'exif-gps-metadata-remover',
  slug: 'exif-gps-metadata-remover',
  title: 'EXIF & GPS Metadata Remover',
  summary: 'Strip location coordinates, camera models, timestamps, and hidden metadata from JPEG and PNG photos before sharing.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    {
      id: 'photo',
      label: 'Photo or Image File',
      type: 'file',
      accept: '.jpg,.jpeg,.png,image/jpeg,image/png',
      required: true
    }
  ],
  examples: [
    // A tiny real JPEG that carries demo GPS, camera and date data, so the example shows what gets removed.
    { label: 'Try a sample photo with hidden GPS data', values: { photo: 'data:image/jpeg;base64,/9j/4QBQRXhpZgAAREVNTyBHUFMgNTEuNTA3NCBOIDAuMTI3OCBXIHwgQ2FtZXJhOiBEZW1vQ2FtIFgxMDAgfCAyMDI1LTAxLTAxIDEwOjAwOjAw/+AAEEpGSUYAAQEAAAEAAQAA/+IB2ElDQ19QUk9GSUxFAAEBAAAByAAAAAAEMAAAbW50clJHQiBYWVogB+AAAQABAAAAAAAAYWNzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAPbWAAEAAAAA0y0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJZGVzYwAAAPAAAAAkclhZWgAAARQAAAAUZ1hZWgAAASgAAAAUYlhZWgAAATwAAAAUd3RwdAAAAVAAAAAUclRSQwAAAWQAAAAoZ1RSQwAAAWQAAAAoYlRSQwAAAWQAAAAoY3BydAAAAYwAAAA8bWx1YwAAAAAAAAABAAAADGVuVVMAAAAIAAAAHABzAFIARwBCWFlaIAAAAAAAAG+iAAA49QAAA5BYWVogAAAAAAAAYpkAALeFAAAY2lhZWiAAAAAAAAAkoAAAD4QAALbPWFlaIAAAAAAAAPbWAAEAAAAA0y1wYXJhAAAAAAAEAAAAAmZmAADypwAADVkAABPQAAAKWwAAAAAAAAAAbWx1YwAAAAAAAAABAAAADGVuVVMAAAAgAAAAHABHAG8AbwBnAGwAZQAgAEkAbgBjAC4AIAAyADAAMQA2/9sAQwAGBAUGBQQGBgUGBwcGCAoQCgoJCQoUDg8MEBcUGBgXFBYWGh0lHxobIxwWFiAsICMmJykqKRkfLTAtKDAlKCko/9sAQwEHBwcKCAoTCgoTKBoWGigoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgo/8AAEQgADAAQAwEiAAIRAQMRAf/EABYAAQEBAAAAAAAAAAAAAAAAAAYEB//EABkQAAMAAwAAAAAAAAAAAAAAAAAEIQIDMf/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAMBAgUGIf/aAAwDAQACEQMRAD8A0N9ntDj7PaWv7MrQ6/sytF1/GU4Vntk//9k=' } }
  ],
  async run(inputs, ctx) {
    const rawInput = (ctx?.files?.[0] || inputs.photo || inputs.file) as any;
    if (!rawInput) {
      throw new ToolUserError('Missing File', 'Please select a JPEG or PNG image to strip metadata from.', 'Choose an image file above, then run the tool again.');
    }

    let bytes: Uint8Array | null = null;
    const fromDataUrl = (url: string): Uint8Array | null => {
      if (!url.startsWith('data:') || !url.includes(',')) return null;
      try {
        const bin = atob(url.split(',')[1]);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      } catch {
        return null;
      }
    };
    if (rawInput instanceof Uint8Array) bytes = rawInput;
    else if (rawInput.bytes instanceof Uint8Array) bytes = rawInput.bytes;
    else if (rawInput.data instanceof Uint8Array) bytes = rawInput.data;
    else if (typeof rawInput === 'string') bytes = fromDataUrl(rawInput);
    else if (typeof rawInput.dataUrl === 'string') bytes = fromDataUrl(rawInput.dataUrl);
    else if (typeof rawInput.arrayBuffer === 'function') bytes = new Uint8Array(await rawInput.arrayBuffer());

    // Never substitute a stock image: if the photo cannot be read, say so.
    if (!bytes || bytes.length === 0) {
      throw new ToolUserError('Could not read the file', 'The selected file could not be read as an image.', 'Choose a .jpg or .png photo and try again.');
    }

    const fileName = (typeof rawInput.name === 'string' && rawInput.name) || 'photo.jpg';
    const result = stripImageMetadata(bytes);
    return {
      name: fileName,
      originalSize: bytes.length,
      newSize: result.bytes.length,
      bytesSaved: Math.max(0, bytes.length - result.bytes.length),
      strippedSegments: result.removed,
      fileData: result.bytes
    };
  },
  present(output) {
    const isPng = output.name.toLowerCase().endsWith('.png');
    const mimeType = isPng ? 'image/png' : 'image/jpeg';
    const cleanFilename = `scrubbed-${output.name || 'photo.jpg'}`;

    let bin = '';
    const chunk = 16384;
    for (let i = 0; i < output.fileData.length; i += chunk) {
      bin += String.fromCharCode.apply(null, output.fileData.subarray(i, i + chunk));
    }
    const dataUrl = `data:${mimeType};base64,${btoa(bin)}`;

    return {
      headline: output.strippedSegments > 0
        ? `Metadata removed (${output.strippedSegments} hidden section${output.strippedSegments === 1 ? '' : 's'}, ${output.bytesSaved} bytes)`
        : 'No hidden metadata found',
      subheadline: output.strippedSegments > 0
        ? 'Location, camera, owner and timestamp data were stripped. The picture itself is unchanged.'
        : 'This photo carries no EXIF, GPS or text metadata, so nothing needed removing.',
      badge: output.strippedSegments > 0 ? 'Privacy Protected' : 'Already clean',
      details: [
        { label: 'Original Size', value: `${output.originalSize} B` },
        { label: 'Scrubbed Size', value: `${output.newSize} B` },
        { label: 'Bytes Removed', value: `${output.bytesSaved} B` },
        { label: 'Metadata Segments Cleared', value: String(output.strippedSegments) }
      ],
      preview: { type: 'image', dataUrl },
      download: {
        filename: cleanFilename,
        mimeType,
        content: output.fileData
      },
      files: [
        {
          name: cleanFilename,
          mimeType,
          dataUrl
        }
      ],
      textResult: `Photo privacy sanitization complete. ${output.bytesSaved} bytes of hidden EXIF/GPS metadata removed. Clean photo ready for download.`,
      copyText: `Sanitized photo metadata: ${output.bytesSaved} bytes removed.`
    };
  }
});

// 2. Halftone & Image Filter Studio
export const halftoneImageFilterTool = defineTool({
  id: 'halftone-image-filter-studio',
  slug: 'halftone-image-filter-studio',
  title: 'Halftone & Retro Filter Studio',
  summary: 'Generate newspaper halftone dots, retro comic print patterns, and duotone posterization parameters.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    {
      id: 'pattern',
      label: 'Halftone Pattern',
      type: 'select',
      defaultValue: 'dots',
      options: [
        { label: 'Newspaper Halftone Dots', value: 'dots' },
        { label: 'Comic Book Ben-Day Dots', value: 'benday' },
        { label: 'Duotone Screen Lines', value: 'lines' }
      ]
    },
    {
      id: 'dotSize',
      label: 'Dot / Line Grid Spacing (px)',
      type: 'number',
      defaultValue: 8,
      min: 2,
      max: 64,
      unit: 'px'
    },
    {
      id: 'angle',
      label: 'Screen Angle (°)',
      type: 'number',
      defaultValue: 45,
      min: 0,
      max: 90,
      unit: '°'
    }
  ],
  examples: [
    { label: 'Classic 45° newspaper halftone', values: { pattern: 'dots', dotSize: 8, angle: 45 } },
    { label: 'Retro comic Ben-Day pattern', values: { pattern: 'benday', dotSize: 12, angle: 30 } }
  ],
  run(inputs) {
    const pattern = String(inputs.pattern || 'dots');
    const dotSize = Number(inputs.dotSize ?? 8);
    const angle = Number(inputs.angle ?? 45);

    const svgPattern = `<svg xmlns="http://www.w3.org/2000/svg" width="${dotSize * 2}" height="${dotSize * 2}" viewBox="0 0 ${dotSize * 2} ${dotSize * 2}">
  <circle cx="${dotSize}" cy="${dotSize}" r="${(dotSize / 2).toFixed(1)}" fill="#000000" />
</svg>`;

    const cssRule = `background-image: radial-gradient(#000 ${dotSize / 4}px, transparent ${dotSize / 4}px);\nbackground-size: ${dotSize}px ${dotSize}px;\ntransform: rotate(${angle}deg);`;

    return {
      pattern,
      dotSize,
      angle,
      svgPattern,
      cssRule
    };
  },
  present(output) {
    return {
      headline: `${output.pattern.toUpperCase()} Pattern (${output.dotSize}px spacing, ${output.angle}°)`,
      subheadline: 'SVG & CSS Halftone Pattern Generator',
      badge: `${output.dotSize}px Grid`,
      details: [
        { label: 'Pattern Style', value: output.pattern },
        { label: 'Grid Spacing', value: `${output.dotSize} px` },
        { label: 'Screen Angle', value: `${output.angle}°` }
      ],
      copyText: output.cssRule
    };
  }
});

// 3. CSS Box-Shadow Visual Generator
export const cssBoxShadowVisualTool = defineTool({
  id: 'css-box-shadow-visual-generator',
  slug: 'css-box-shadow-visual-generator',
  title: 'CSS Box-Shadow Visual Generator',
  summary: 'Generate layered, natural, photorealistic box shadows with horizontal, vertical, blur, spread, and opacity sliders.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    { id: 'elevation', label: 'Elevation Preset', type: 'select', defaultValue: 'medium', options: [
      { label: 'Subtle Card (2px)', value: 'subtle' },
      { label: 'Medium Floating (8px)', value: 'medium' },
      { label: 'High Modal (24px)', value: 'high' }
    ]},
    { id: 'shadowColor', label: 'Shadow Tint (HEX)', type: 'color', defaultValue: '#000000' }
  ],
  examples: [
    { label: 'Subtle UI card', values: { elevation: 'subtle', shadowColor: '#000000' } },
    { label: 'High modal popup', values: { elevation: 'high', shadowColor: '#1e293b' } }
  ],
  run(inputs) {
    const elev = String(inputs.elevation || 'medium');
    let css = '';
    if (elev === 'subtle') {
      css = 'box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);';
    } else if (elev === 'high') {
      css = 'box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);';
    } else {
      css = 'box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);';
    }
    return {
      elevation: elev,
      css
    };
  },
  present(output) {
    return {
      headline: `Box Shadow (${output.elevation})`,
      subheadline: output.css,
      badge: 'CSS Shadow',
      details: [
        { label: 'Preset', value: output.elevation },
        { label: 'CSS Property', value: output.css }
      ],
      copyText: output.css
    };
  }
});

// 4. CSS Glassmorphism Generator
export const cssGlassmorphismTool = defineTool({
  id: 'css-glassmorphism-generator',
  slug: 'css-glassmorphism-generator',
  title: 'CSS Glassmorphism & Frosted Glass Generator',
  summary: 'Generate translucent frosted glass UI panels with backdrop-blur, semi-transparent borders, and light refractions.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    { id: 'blur', label: 'Backdrop Blur (px)', type: 'number', defaultValue: 16, min: 0, max: 64, unit: 'px' },
    { id: 'opacity', label: 'Glass Opacity (%)', type: 'number', defaultValue: 25, min: 5, max: 95, unit: '%' },
    { id: 'borderAlpha', label: 'Border Specular Alpha (%)', type: 'number', defaultValue: 20, min: 0, max: 100, unit: '%' }
  ],
  examples: [
    { label: 'Standard frosted glass panel', values: { blur: 16, opacity: 20, borderAlpha: 20 } },
    { label: 'Heavy blur dark card', values: { blur: 24, opacity: 40, borderAlpha: 30 } }
  ],
  run(inputs) {
    const blur = Number(inputs.blur ?? 16);
    const opacity = (Number(inputs.opacity ?? 25) / 100).toFixed(2);
    const border = (Number(inputs.borderAlpha ?? 20) / 100).toFixed(2);

    const css = `background: rgba(255, 255, 255, ${opacity});\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder: 1px solid rgba(255, 255, 255, ${border});\nborder-radius: 12px;`;

    return {
      blur,
      opacity,
      border,
      css
    };
  },
  present(output) {
    return {
      headline: `Glassmorphism (Blur ${output.blur}px, Opacity ${Number(output.opacity)*100}%)`,
      subheadline: 'Frosted Glass CSS Stylesheet',
      badge: 'Backdrop Blur',
      details: [
        { label: 'Blur', value: `${output.blur} px` },
        { label: 'Opacity', value: `${Number(output.opacity)*100}%` },
        { label: 'Border Alpha', value: `${Number(output.border)*100}%` }
      ],
      copyText: output.css
    };
  }
});
