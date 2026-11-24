/**
 * 3D CAD, Hardware Diagnostics & Interactive Micro-Apps (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';
import { formatMoney } from '../../currency';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });


// 1. 3D Print Filament Cost & Weight Estimator
export const filamentCostTool = defineTool({
  id: '3d-print-filament-cost-weight-estimator',
  slug: '3d-print-filament-cost-weight-estimator',
  title: '3D Print Filament Cost & Weight Estimator',
  summary: 'Calculate material cost per 3D print based on grams used, spool price ($/kg), and filament density (PLA, PETG, ABS).',
  category: '3D & CAD',
  categoryId: '3d-cad-spatial-browser-tools',
  status: 'ready',
  inputs: [
    { id: 'gramsUsed', label: 'Filament Weight (Grams)', type: 'number', defaultValue: 120, min: 1, unit: 'g', required: true },
    { id: 'spoolPrice', label: '1kg Spool Price', type: 'number', defaultValue: 22, min: 5, unit: '₹', required: true },
    {
      id: 'material',
      label: 'Filament Material',
      type: 'select',
      defaultValue: 'pla',
      options: [
        { label: 'PLA (Density ~1.24 g/cm³)', value: 'pla' },
        { label: 'PETG (Density ~1.27 g/cm³)', value: 'petg' },
        { label: 'ABS / ASA (Density ~1.04 g/cm³)', value: 'abs' },
        { label: 'TPU Flexible (Density ~1.21 g/cm³)', value: 'tpu' }
      ]
    }
  ],
  examples: [
    { label: '120g PLA print with $22 spool', values: { gramsUsed: 120, spoolPrice: 22, material: 'pla' } }
  ],
  run(inputs) {
    const g = Number(inputs.gramsUsed ?? 120);
    const price = Number(inputs.spoolPrice ?? 22);
    const mat = String(inputs.material || 'pla').toUpperCase();

    const costPerGram = price / 1000;
    const printCost = g * costPerGram;
    const printsPerSpool = Math.floor(1000 / g);

    return {
      printCost: Number(printCost.toFixed(2)),
      gramsUsed: g,
      printsPerSpool,
      material: mat
    };
  },
  present(output) {
    return {
      headline: `Print Cost: ${money(output.printCost, output.currency)} (${output.gramsUsed}g ${output.material})`,
      subheadline: `Yield: ~${output.printsPerSpool} copies from a standard 1kg spool`,
      badge: `${money(output.printCost, output.currency)}`,
      details: [
        { label: 'Material Cost per Print', value: `${money(output.printCost, output.currency)}` },
        { label: 'Weight Used', value: `${output.gramsUsed} g` },
        { label: 'Estimated Prints per Spool', value: `${output.printsPerSpool} prints` }
      ],
      copyText: `3D Print Cost: ${money(output.printCost, output.currency)} (${output.gramsUsed}g ${output.material})`
    };
  }
});

// 2. Wi-Fi QR Code Poster Generator
export const wifiQrCodeTool = defineTool({
  id: 'wi-fi-qr-code-poster-generator',
  slug: 'wi-fi-qr-code-poster-generator',
  title: 'Wi-Fi Network QR Code String Generator',
  summary: 'Generate standardized Wi-Fi connection strings (WIFI:S:ssid;T:WPA;P:password;;) for one-tap guest connection cards.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'ssid', label: 'Wi-Fi Network Name (SSID)', type: 'text', defaultValue: 'Guest_WiFi_5G', required: true },
    { id: 'password', label: 'Wi-Fi Password', type: 'text', defaultValue: 'SuperSecret2026', required: true },
    {
      id: 'authType',
      label: 'Security Encryption',
      type: 'select',
      defaultValue: 'WPA',
      options: [
        { label: 'WPA / WPA2 / WPA3 (Standard)', value: 'WPA' },
        { label: 'WEP (Legacy)', value: 'WEP' },
        { label: 'Open (No Password)', value: 'nopass' }
      ]
    }
  ],
  examples: [
    { label: 'Home WPA2 Network', values: { ssid: 'Home_Net', password: 'Password123', authType: 'WPA' } }
  ],
  run(inputs) {
    const ssid = String(inputs.ssid || 'Network').trim();
    const pwd = String(inputs.password || '');
    const auth = String(inputs.authType || 'WPA');

    const wifiString = `WIFI:S:${ssid};T:${auth};P:${pwd};;`;

    return {
      wifiString,
      ssid,
      auth
    };
  },
  present(output) {
    return {
      headline: `Wi-Fi Connect: "${output.ssid}"`,
      subheadline: output.wifiString,
      badge: output.auth,
      details: [
        { label: 'Network SSID', value: output.ssid },
        { label: 'Security', value: output.auth },
        { label: 'QR Payload String', value: output.wifiString }
      ],
      copyText: output.wifiString
    };
  }
});

// 3. Golden Ratio & Rule of Thirds Overlay Tool
export const goldenRatioOverlayTool = defineTool({
  id: 'golden-ratio-rule-of-thirds-overlay-tool',
  slug: 'golden-ratio-rule-of-thirds-overlay-tool',
  title: 'Golden Ratio & Rule of Thirds Grid Calculator',
  summary: 'Calculate divine proportion phi (1.618) sections and rule-of-thirds focal coordinate lines for any canvas width and height.',
  category: '3D & CAD',
  categoryId: '3d-cad-spatial-browser-tools',
  status: 'ready',
  inputs: [
    { id: 'width', label: 'Canvas Width (px)', type: 'number', defaultValue: 1920, min: 100, unit: 'px', required: true },
    { id: 'height', label: 'Canvas Height (px)', type: 'number', defaultValue: 1080, min: 100, unit: 'px', required: true }
  ],
  examples: [
    { label: '1080p Full HD (1920×1080)', values: { width: 1920, height: 1080 } },
    { label: '4K UHD (3840×2160)', values: { width: 3840, height: 2160 } }
  ],
  run(inputs) {
    const w = Number(inputs.width ?? 1920);
    const h = Number(inputs.height ?? 1080);

    // Rule of thirds lines: 1/3 and 2/3
    const thirdsX1 = Math.round(w / 3);
    const thirdsX2 = Math.round((w * 2) / 3);
    const thirdsY1 = Math.round(h / 3);
    const thirdsY2 = Math.round((h * 2) / 3);

    // Golden ratio (phi = 1.6180339887) -> ratio 0.618
    const goldenX1 = Math.round(w * 0.382);
    const goldenX2 = Math.round(w * 0.618);
    const goldenY1 = Math.round(h * 0.382);
    const goldenY2 = Math.round(h * 0.618);

    return {
      w,
      h,
      thirds: `Vertical: ${thirdsX1}px, ${thirdsX2}px | Horizontal: ${thirdsY1}px, ${thirdsY2}px`,
      golden: `Vertical: ${goldenX1}px, ${goldenX2}px | Horizontal: ${goldenY1}px, ${goldenY2}px`
    };
  },
  present(output) {
    return {
      headline: `Composition Coordinates (${output.w} × ${output.h} px)`,
      subheadline: `Rule of Thirds & Golden Ratio Grid Lines`,
      badge: 'Grid Lines',
      details: [
        { label: 'Rule of Thirds Lines', value: output.thirds },
        { label: 'Golden Ratio (Phi) Lines', value: output.golden }
      ],
      copyText: `Rule of Thirds: ${output.thirds}; Golden Ratio: ${output.golden}`
    };
  }
});
