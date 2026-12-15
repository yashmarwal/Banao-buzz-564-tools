/**
 * Standards-Compliant QR & Code-128 Barcode Engines (Section 2.5-2.7, 7 & Phase 2)
 * Real Reed-Solomon QR codes and Code-128 linear barcode generation.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { generateQrCode } from '../../core/qr-code';

// 1. Standards-Compliant QR Code Generator
export const qrCodeGeneratorTool = defineTool({
  id: 'qr-code-generator',
  slug: 'qr-code-generator',
  title: 'QR Code Generator',
  summary: 'Generate ISO/IEC 18004 standards-compliant QR codes with Reed-Solomon error correction and SVG/PNG export.',
  category: 'Security & Design',
  categoryId: 'security-design',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'QR Code Content (URL, Text, or Contact)',
      type: 'textarea',
      defaultValue: 'https://banaobuzz.dev',
      required: true,
      placeholder: 'Enter website URL, plain text, or phone number...'
    },
    {
      id: 'size',
      label: 'Image Dimensions (Pixels)',
      type: 'number',
      defaultValue: 300,
      min: 100,
      max: 1000,
      step: 50,
      inputMode: 'numeric'
    },
    {
      id: 'darkColor',
      label: 'Foreground Color',
      type: 'color',
      defaultValue: '#000000',
      help: 'The dots of the code. Keep it much darker than the background so phones can scan it.'
    },
    {
      id: 'lightColor',
      label: 'Background Color',
      type: 'color',
      defaultValue: '#ffffff',
      help: 'Behind the dots. White or a very light colour scans best.'
    }
  ],
  examples: [
    { label: 'Website Link', values: { text: 'https://banaobuzz.dev', size: 300, darkColor: '#000000', lightColor: '#ffffff' } },
    { label: 'Wi-Fi Network', values: { text: 'WIFI:S:MyNetwork;T:WPA;P:SecretPassword;;', size: 300, darkColor: '#000000', lightColor: '#ffffff' } }
  ],
  run(inputs) {
    const text = String(inputs.text || 'https://banaobuzz.dev').trim();
    if (!text) throw new ToolUserError('Empty Content', 'QR code content cannot be empty.', 'Enter text or a URL.', 'text');

    const size = Math.max(100, Math.min(1000, Number(inputs.size) || 300));
    const fg = String(inputs.darkColor || '#000000');
    const bg = String(inputs.lightColor || '#ffffff');

    const qr = generateQrCode(text, size, fg, bg);

    return {
      text,
      size,
      modules: qr.size,
      svg: qr.svg,
      dataUrl: qr.dataUrl
    };
  },
  present(output) {
    return {
      headline: `QR Code Generated (${output.modules}x${output.modules} Grid)`,
      subheadline: `Content: "${output.text.length > 50 ? output.text.slice(0, 47) + '...' : output.text}"`,
      badge: 'Ready to scan',
      svg: output.svg,
      dataUrl: output.dataUrl,
      preview: {
        type: 'svg',
        svgContent: output.svg,
        dataUrl: output.dataUrl
      },
      download: {
        filename: 'qrcode.svg',
        mimeType: 'image/svg+xml',
        content: output.svg
      },
      details: [
        { label: 'Grid Dimensions', value: `${output.modules} x ${output.modules} modules` },
        { label: 'Resolution', value: `${output.size} x ${output.size} px` },
        { label: 'Encoded Text', value: output.text }
      ],
      copyText: output.text
    };
  }
});

// 2. Code-128 Linear Barcode Generator
// Standard Code-128 patterns (each 11 bits)
const CODE128_PATTERNS = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
  '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
  '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
  '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
  '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
  '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
  '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
  '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
  '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
  '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
  '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
  '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
  '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
  '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
  '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
  '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
  '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
  '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
  '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
  '11010011100', '1100011101011' // Stop character (13 bits)
];

export function encodeCode128B(text: string): { bits: string; checksum: number } {
  // Start B = index 104
  const startCode = 104;
  const indices = [startCode];
  let checkSum = startCode;

  for (let i = 0; i < text.length; i++) {
    const ascii = text.charCodeAt(i);
    if (ascii < 32 || ascii > 126) {
      throw new ToolUserError('Unsupported Character', `Character "${text[i]}" is outside ASCII 32-126 for Code 128B.`, 'Use standard alphanumeric characters.', 'text');
    }
    const val = ascii - 32;
    indices.push(val);
    checkSum += val * (i + 1);
  }

  const checkIndex = checkSum % 103;
  indices.push(checkIndex);
  indices.push(106); // Stop pattern

  let bits = '';
  for (const idx of indices) {
    bits += CODE128_PATTERNS[idx];
  }

  return { bits, checksum: checkIndex };
}

export const barcodeGeneratorTool = defineTool({
  id: 'barcode-generator',
  slug: 'barcode-generator',
  title: 'Code-128 Linear Barcode Generator',
  summary: 'Generate high-density Code-128 linear barcodes with automatic check digit calculation and crisp SVG vector download.',
  category: 'Security & Design',
  categoryId: 'security-design',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Barcode Data',
      type: 'text',
      defaultValue: 'BANAO-BUZZ-2026',
      required: true,
      placeholder: 'Enter letters, numbers, or symbols...'
    },
    {
      id: 'barHeight',
      label: 'Bar Height (Pixels)',
      type: 'number',
      defaultValue: 80,
      min: 30,
      max: 200,
      inputMode: 'numeric'
    },
    {
      id: 'barWidth',
      label: 'Module Width (Pixels)',
      type: 'number',
      defaultValue: 2,
      min: 1,
      max: 5,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: 'SKU Inventory Number', values: { text: 'SKU-987654321', barHeight: 80, barWidth: 2 } },
    { label: 'Order Tracking ID', values: { text: 'TRACK-2026-XYZ', barHeight: 80, barWidth: 2 } }
  ],
  run(inputs) {
    const text = String(inputs.text || 'BANAO-BUZZ-2026').trim();
    if (!text) throw new ToolUserError('Missing Input', 'Please enter text to encode into a barcode.', 'Enter text or alphanumeric characters.', 'text');

    const barHeight = Math.max(30, Math.min(200, Number(inputs.barHeight) || 80));
    const barWidth = Math.max(1, Math.min(5, Number(inputs.barWidth) || 2));

    const { bits, checksum } = encodeCode128B(text);

    const quietZone = 20; // 10 modules on each side
    const totalWidth = bits.length * barWidth + quietZone * 2;
    const totalHeight = barHeight + 35; // Extra space for human-readable label

    let rects = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') {
        const x = quietZone + i * barWidth;
        rects += `<rect x="${x}" y="10" width="${barWidth}" height="${barHeight}" fill="#000000"/>`;
      }
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
      <rect width="100%" height="100%" fill="#ffffff"/>
      ${rects}
      <text x="${totalWidth / 2}" y="${barHeight + 28}" font-family="monospace, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#000000">${text}</text>
    </svg>`;

    return {
      text,
      checksum,
      width: totalWidth,
      height: totalHeight,
      svg,
      dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
    };
  },
  present(output) {
    return {
      headline: `Code-128 Barcode: ${output.text}`,
      subheadline: `Checksum Modulo-103: ${output.checksum} • Dimensions: ${output.width}x${output.height}px`,
      badge: 'Code-128',
      download: {
        filename: `${output.text.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}-barcode.svg`,
        mimeType: 'image/svg+xml',
        content: output.svg
      },
      details: [
        { label: 'Encoded Text', value: output.text },
        { label: 'Check Digit', value: String(output.checksum) },
        { label: 'Standard', value: 'Code-128 Subset B' },
        { label: 'Vector Dimensions', value: `${output.width} x ${output.height} px` }
      ],
      copyText: output.text
    };
  }
});
