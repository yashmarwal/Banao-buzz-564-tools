/**
 * Security, Cryptography & Design System Tools (Section 3.1 & 3.3)
 * Pure WebCrypto randomness, ISO/IEC 18004 standard QR Code engine, and WCAG math.
 */

import { defineTool, ToolUserError } from '../../core/define-tool';
import { generateRandomNumbers } from '../../core/archetypes';
import { generateQrCode } from '../../core/qr-code';
import { calculateWcagContrast } from '../image-design';
import { calculateAspectRatio } from '../../devtools';

// 11. Secure Cryptographic Random Number Generator
export const cryptoRandomGeneratorTool = defineTool({
  id: 'secure-random-number-generator-crypto',
  slug: 'secure-random-number-generator-crypto',
  title: 'Cryptographic Secure Random Generator',
  summary: 'Generate unbiased, high-entropy random numbers using browser-hardware WebCrypto randomness.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'min',
      label: 'Minimum Value',
      type: 'number',
      defaultValue: 1,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'max',
      label: 'Maximum Value',
      type: 'number',
      defaultValue: 100,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'count',
      label: 'Quantity to Generate',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
      required: true,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: '5 Numbers (1 to 100)', values: { min: 1, max: 100, count: 5 } },
    { label: '10 Dice Rolls (1 to 6)', values: { min: 1, max: 6, count: 10 } }
  ],
  run(inputs) {
    const min = Math.round(Number(inputs.min) || 0);
    const max = Math.round(Number(inputs.max) || 100);
    const count = Math.max(1, Math.min(100, Math.round(Number(inputs.count) || 1)));

    if (min >= max) {
      throw new ToolUserError('Invalid Range', 'Minimum value must be less than maximum value.', 'Adjust your range so min < max.', 'min');
    }

    return generateRandomNumbers(min, max, count);
  },
  present(output) {
    const listStr = output.numbers.join(', ');
    return {
      headline: `Generated: ${listStr}`,
      subheadline: `${output.count} secure integer${output.count > 1 ? 's' : ''} in range [${output.min}, ${output.max}]`,
      badge: 'WebCrypto CSPRNG',
      details: [
        { label: 'Random Numbers', value: listStr },
        { label: 'Minimum Bound', value: output.min },
        { label: 'Maximum Bound', value: output.max },
        { label: 'Entropy Source', value: 'Hardware CSPRNG (crypto.getRandomValues)' }
      ],
      copyText: listStr
    };
  }
});

// 12. Re-export official QR Code generator from barcode-qr
export { qrCodeGeneratorTool as qrCodeTool } from './barcode-qr';

// 13. WCAG Contrast Ratio Checker
export const contrastCheckerTool = defineTool({
  id: 'wcag-aa-aaa-color-contrast-checker',
  slug: 'wcag-aa-aaa-color-contrast-checker',
  title: 'WCAG Contrast Ratio Accessibility Checker',
  summary: 'Verify color contrast compliance against WCAG 2.1 AA and AAA accessibility standards.',
  category: 'CSS & Web Design',
  categoryId: 'css-web-design',
  status: 'ready',
  inputs: [
    {
      id: 'foreground',
      label: 'Text / Foreground Color',
      type: 'color',
      defaultValue: '#111827',
      required: true
    },
    {
      id: 'background',
      label: 'Background Color',
      type: 'color',
      defaultValue: '#FFFFFF',
      required: true
    }
  ],
  examples: [
    { label: 'Dark Charcoal on White (#111827 on #FFF)', values: { foreground: '#111827', background: '#FFFFFF' } },
    { label: 'Blue Brand Color on White (#0F62FE on #FFF)', values: { foreground: '#0F62FE', background: '#FFFFFF' } }
  ],
  run(inputs) {
    const fg = String(inputs.foreground || inputs.fg || '#111827');
    const bg = String(inputs.background || inputs.bg || '#FFFFFF');
    const res = calculateWcagContrast(fg, bg);
    const rating = res.ratio >= 7.0 ? 'AAA Passed' : res.ratio >= 4.5 ? 'AA Passed' : 'Fail';
    return {
      ratio: res.ratio,
      ratioString: res.contrastRatio,
      rating,
      foreground: fg,
      background: bg,
      aaNormal: res.aaNormalText === 'PASS',
      aaLarge: res.aaLargeText === 'PASS',
      aaaNormal: res.aaaNormalText === 'PASS',
      aaaLarge: res.aaaLargeText === 'PASS'
    };
  },
  present(output) {
    const aaPass = output.ratio >= 4.5 ? 'PASS' : 'FAIL';
    const aaaPass = output.ratio >= 7.0 ? 'PASS' : 'FAIL';
    const rating = output.rating || (output.ratio >= 7.0 ? 'AAA Passed' : output.ratio >= 4.5 ? 'AA Passed' : 'Fail');

    return {
      headline: `Contrast Ratio: ${output.ratioString} (${rating})`,
      subheadline: `${output.foreground} on ${output.background}`,
      badge: rating,
      ratioString: output.ratioString,
      rating,
      details: [
        { label: 'Contrast Ratio', value: output.ratioString },
        { label: 'WCAG AA Normal Text (>= 4.5:1)', value: aaPass },
        { label: 'WCAG AA Large Text (>= 3.0:1)', value: output.ratio >= 3.0 ? 'PASS' : 'FAIL' },
        { label: 'WCAG AAA Normal Text (>= 7.0:1)', value: aaaPass }
      ],
      copyText: `Contrast Ratio: ${output.ratioString} (${rating})`
    };
  }
});

// 14. Aspect Ratio Calculator & Presets
export const aspectRatioTool = defineTool({
  id: 'aspect-ratio-letterbox-pillarbox-calculator',
  slug: 'aspect-ratio-letterbox-pillarbox-calculator',
  title: 'Aspect Ratio Calculator & Social Video Presets',
  summary: 'Find simplified aspect ratios, calculate dimensions, and pick social video dimensions.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'width',
      label: 'Width (Pixels)',
      type: 'number',
      unit: 'px',
      defaultValue: 1920,
      min: 1,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'height',
      label: 'Height (Pixels)',
      type: 'number',
      unit: 'px',
      defaultValue: 1080,
      min: 1,
      required: true,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: 'Full HD 1080p (1920 × 1080)', values: { width: 1920, height: 1080 } },
    { label: 'Instagram Story / Reels (1080 × 1920)', values: { width: 1080, height: 1920 } },
    { label: 'Square Post (1080 × 1080)', values: { width: 1080, height: 1080 } }
  ],
  run(inputs) {
    const w = Math.round(Number(inputs.width || inputs.w) || 1920);
    const h = Math.round(Number(inputs.height || inputs.h) || 1080);
    const res = calculateAspectRatio(w, h);
    const orientation = w > h ? 'Landscape' : w < h ? 'Portrait' : 'Square';
    return {
      width: w,
      height: h,
      gcd: res.gcd,
      ratioString: res.ratioString,
      decimal: res.decimal,
      orientation
    };
  },
  present(output) {
    const dec = (output.width / output.height).toFixed(3);
    return {
      headline: `Aspect Ratio: ${output.ratioString}`,
      subheadline: `${output.width} × ${output.height} px (Decimal multiplier: ${dec})`,
      badge: output.ratioString,
      gcd: output.gcd,
      ratioString: output.ratioString,
      details: [
        { label: 'Aspect Ratio', value: output.ratioString },
        { label: 'Decimal Ratio', value: dec },
        { label: 'Width', value: `${output.width} px` },
        { label: 'Height', value: `${output.height} px` },
        { label: 'Greatest Common Divisor', value: output.gcd }
      ],
      copyText: `Aspect Ratio: ${output.ratioString} (${output.width}x${output.height}px)`
    };
  }
});
