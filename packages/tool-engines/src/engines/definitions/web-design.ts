/**
 * Web Design, CSS, SVG & Accessibility Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. PX ↔ REM ↔ EM ↔ PT Converter
export const pxRemEmConverterTool = defineTool({
  id: 'px-rem-em-pt-converter',
  slug: 'px-rem-em-pt-converter',
  title: 'PX ↔ REM ↔ EM ↔ PT Converter',
  summary: 'Interconvert typography pixel values to CSS rem, em, and print pt units with customizable base root font-size.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'px', label: 'Pixel Size (px)', type: 'number', defaultValue: 16, min: 1, unit: 'px', required: true },
    { id: 'basePx', label: 'Root Base Font Size (px)', type: 'number', defaultValue: 16, min: 1, unit: 'px' }
  ],
  examples: [
    { label: '16px with standard 16px root', values: { px: 16, basePx: 16 } },
    { label: '24px heading size', values: { px: 24, basePx: 16 } },
    { label: '14px body text', values: { px: 14, basePx: 16 } }
  ],
  run(inputs) {
    const px = Number(inputs.px ?? 16);
    const base = Number(inputs.basePx ?? 16);

    const rem = Number((px / base).toFixed(4));
    const em = rem;
    // 1 pt = 1/72 inch, 1 px = 1/96 inch -> 1 pt = 1.333 px -> pt = px * 0.75
    const pt = Number((px * 0.75).toFixed(2));

    return {
      px,
      base,
      rem,
      em,
      pt
    };
  },
  present(output) {
    return {
      headline: `${output.px}px = ${output.rem}rem (${output.pt}pt)`,
      subheadline: `Based on root font-size ${output.base}px`,
      badge: `${output.rem}rem`,
      details: [
        { label: 'Pixels (px)', value: `${output.px} px` },
        { label: 'CSS Root Units (rem)', value: `${output.rem} rem` },
        { label: 'Relative Units (em)', value: `${output.em} em` },
        { label: 'Print Typography (pt)', value: `${output.pt} pt` }
      ],
      copyText: `${output.rem}rem`
    };
  }
});

// 2. Fluid Typography clamp() Calculator
export const fluidTypographyClampTool = defineTool({
  id: 'fluid-typography-clamp-calculator',
  slug: 'fluid-typography-clamp-calculator',
  title: 'Fluid Typography clamp() Calculator',
  summary: 'Generate responsive CSS font-size: clamp(MIN, VAL, MAX) formulas that scale smoothly across mobile and desktop.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'minFont', label: 'Minimum Font Size (px)', type: 'number', defaultValue: 16, min: 8, unit: 'px', required: true },
    { id: 'maxFont', label: 'Maximum Font Size (px)', type: 'number', defaultValue: 32, min: 8, unit: 'px', required: true },
    { id: 'minVw', label: 'Min Viewport Width (px)', type: 'number', defaultValue: 390, min: 240, unit: 'px' },
    { id: 'maxVw', label: 'Max Viewport Width (px)', type: 'number', defaultValue: 1280, min: 320, unit: 'px' }
  ],
  examples: [
    { label: 'Heading fluid scaling (16px to 32px)', values: { minFont: 16, maxFont: 32, minVw: 390, maxVw: 1280 } }
  ],
  run(inputs) {
    const minF = Number(inputs.minFont ?? 16);
    const maxF = Number(inputs.maxFont ?? 32);
    const minW = Number(inputs.minVw ?? 390);
    const maxW = Number(inputs.maxVw ?? 1280);

    const slope = (maxF - minF) / (maxW - minW);
    const yIntersection = -minW * slope + minF;

    const slopeVw = Number((slope * 100).toFixed(2));
    const interceptRem = Number((yIntersection / 16).toFixed(4));
    const minRem = Number((minF / 16).toFixed(3));
    const maxRem = Number((maxF / 16).toFixed(3));

    const clampCss = `font-size: clamp(${minRem}rem, ${interceptRem}rem + ${slopeVw}vw, ${maxRem}rem);`;

    return {
      clampCss,
      minF,
      maxF,
      slopeVw,
      interceptRem
    };
  },
  present(output) {
    return {
      headline: output.clampCss,
      subheadline: `Smooth fluid scale between ${output.minF}px and ${output.maxF}px`,
      badge: 'Fluid clamp()',
      details: [
        { label: 'CSS Property', value: output.clampCss },
        { label: 'Rate of Scaling', value: `${output.slopeVw}vw` }
      ],
      copyText: output.clampCss
    };
  }
});

// 3. Color-Blindness Simulator
export const colorBlindnessSimulatorTool = defineTool({
  id: 'color-blindness-simulator',
  slug: 'color-blindness-simulator',
  title: 'Color-Blindness Simulator (Protanopia, Deuteranopia, Tritanopia)',
  summary: 'Simulate how any HEX color appears to users with red-green or blue-yellow color vision deficiencies.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'hexColor', label: 'Input Color (HEX)', type: 'color', defaultValue: '#3B82F6', required: true }
  ],
  examples: [
    { label: 'Simulate Tailwind Primary Blue (#3B82F6)', values: { hexColor: '#3B82F6' } },
    { label: 'Simulate Signal Red (#EF4444)', values: { hexColor: '#EF4444' } }
  ],
  run(inputs) {
    const hex = String(inputs.hexColor || '#3B82F6').trim();

    function parseHex(h: string) {
      let c = h.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }

    function toHex(r: number, g: number, b: number) {
      return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
    }

    const [r, g, b] = parseHex(hex);

    // Brettel/Vienot simulation matrices:
    // Protanopia (L-cone absent):
    const protan = toHex(0.56667 * r + 0.43333 * g, 0.55833 * r + 0.44167 * g, 0.24167 * g + 0.75833 * b);
    // Deuteranopia (M-cone absent):
    const deutan = toHex(0.625 * r + 0.375 * g, 0.7 * r + 0.3 * g, 0.3 * g + 0.7 * b);
    // Tritanopia (S-cone absent):
    const tritan = toHex(0.95 * r + 0.05 * g, 0.43333 * g + 0.56667 * b, 0.475 * g + 0.525 * b);
    // Monochromacy (Achromatopsia):
    const monoVal = 0.299 * r + 0.587 * g + 0.114 * b;
    const mono = toHex(monoVal, monoVal, monoVal);

    return {
      original: hex,
      protanopia: protan,
      deuteranopia: deutan,
      tritanopia: tritan,
      monochromacy: mono
    };
  },
  present(output) {
    return {
      headline: `Original: ${output.original}`,
      subheadline: `Protanopia: ${output.protanopia} • Deuteranopia: ${output.deuteranopia} • Tritanopia: ${output.tritanopia}`,
      badge: output.original,
      details: [
        { label: 'Original', value: output.original },
        { label: 'Protanopia (Red-blind)', value: output.protanopia },
        { label: 'Deuteranopia (Green-blind)', value: output.deuteranopia },
        { label: 'Tritanopia (Blue-blind)', value: output.tritanopia },
        { label: 'Monochromacy (Achromatopsia)', value: output.monochromacy }
      ],
      copyText: `Original: ${output.original}, Protanopia: ${output.protanopia}, Deuteranopia: ${output.deuteranopia}, Tritanopia: ${output.tritanopia}`
    };
  }
});

// 4. SVG-to-CSS Data URI Encoder
export const svgToCssDataUriTool = defineTool({
  id: 'svg-to-css-data-uri-encoder',
  slug: 'svg-to-css-data-uri-encoder',
  title: 'SVG-to-CSS Data URI Encoder',
  summary: 'Encode SVG markup into clean, browser-compatible CSS background-image: url("data:image/svg+xml,...").',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    {
      id: 'svg',
      label: 'SVG Code',
      type: 'textarea',
      defaultValue: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#3B82F6" stroke-width="2"><path d="M5 12l5 5L20 7"/></svg>',
      required: true
    }
  ],
  examples: [
    { label: 'Checkmark SVG to CSS', values: { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="8" fill="red"/></svg>' } }
  ],
  run(inputs) {
    const raw = String(inputs.svg || '').trim();
    if (!raw.includes('<svg')) {
      throw new ToolUserError('Invalid SVG', 'Content must contain an <svg> root element.', 'Paste valid SVG code.');
    }

    // URL encode symbols for CSS data URI
    const encoded = raw
      .replace(/"/g, "'")
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/{/g, '%7B')
      .replace(/}/g, '%7D')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/\s+/g, ' ');

    const cssRule = `background-image: url("data:image/svg+xml,${encoded}");`;

    return {
      cssRule,
      originalChars: raw.length,
      encodedChars: encoded.length
    };
  },
  present(output) {
    return {
      headline: output.cssRule,
      subheadline: 'Ready to paste into CSS background-image',
      badge: 'Data URI',
      details: [
        { label: 'CSS Property', value: output.cssRule },
        { label: 'Encoded Size', value: `${output.encodedChars} characters` }
      ],
      copyText: output.cssRule
    };
  }
});

// 5. SVG-to-React (JSX) / Vue Component Converter
export const svgToReactVueTool = defineTool({
  id: 'svg-to-react-vue-component-converter',
  slug: 'svg-to-react-vue-component-converter',
  title: 'SVG-to-React (JSX) / Vue Component Converter',
  summary: 'Convert raw SVG XML attributes to React camelCase (strokeWidth, viewBox) with TypeScript prop interfaces.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    {
      id: 'target',
      label: 'Target Framework',
      type: 'select',
      defaultValue: 'react',
      options: [
        { label: 'React (TSX Component)', value: 'react' },
        { label: 'Vue 3 (SFC Template)', value: 'vue' }
      ]
    },
    {
      id: 'componentName',
      label: 'Component Name',
      type: 'text',
      defaultValue: 'CheckIcon',
      required: true
    },
    {
      id: 'svg',
      label: 'Raw SVG Markup',
      type: 'textarea',
      defaultValue: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n  <polyline points="20 6 9 17 4 12" />\n</svg>',
      required: true
    }
  ],
  examples: [
    { label: 'Check icon to React TSX', values: { target: 'react', componentName: 'CheckIcon', svg: '<svg width="24" height="24" stroke-width="2"><path d="M5 12l5 5L20 7"/></svg>' } }
  ],
  run(inputs) {
    const framework = String(inputs.target || 'react');
    const name = String(inputs.componentName || 'Icon').replace(/[^a-zA-Z0-9]/g, '');
    const raw = String(inputs.svg || '');

    if (framework === 'react') {
      const jsx = raw
        .replace(/stroke-width/g, 'strokeWidth')
        .replace(/stroke-linecap/g, 'strokeLinecap')
        .replace(/stroke-linejoin/g, 'strokeLinejoin')
        .replace(/fill-rule/g, 'fillRule')
        .replace(/clip-rule/g, 'clipRule')
        .replace(/class=/g, 'className=')
        .replace(/<svg([^>]*)>/, `<svg$1 {...props}>`);

      const component = `import React from 'react';\n\nexport interface ${name}Props extends React.SVGProps<SVGSVGElement> {}\n\nexport const ${name}: React.FC<${name}Props> = (props) => (\n  ${jsx}\n);\n`;

      return {
        component,
        name,
        framework
      };
    } else {
      const template = `<template>\n  ${raw}\n</template>\n\n<script setup lang="ts">\n// ${name} Component\n</script>`;
      return {
        component: template,
        name,
        framework
      };
    }
  },
  present(output) {
    return {
      headline: `${output.name} (${output.framework.toUpperCase()})`,
      subheadline: 'Clean SVG component with typed props',
      badge: output.framework.toUpperCase(),
      details: [
        { label: 'Component Name', value: output.name },
        { label: 'Target', value: output.framework }
      ],
      copyText: output.component
    };
  }
});

// 6. Schema.org JSON-LD Rich Snippet Builder
export const schemaOrgJsonLdTool = defineTool({
  id: 'schemaorg-json-ld-rich-snippet-builder',
  slug: 'schemaorg-json-ld-rich-snippet-builder',
  title: 'Schema.org JSON-LD Rich Snippet Builder',
  summary: 'Generate structured JSON-LD markup for SoftwareApplication, FAQ, Breadcrumbs, and Organization.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    {
      id: 'schemaType',
      label: 'Schema Type',
      type: 'select',
      defaultValue: 'SoftwareApplication',
      options: [
        { label: 'SoftwareApplication (Web App)', value: 'SoftwareApplication' },
        { label: 'Organization (Company / Brand)', value: 'Organization' },
        { label: 'FAQPage (Q&A Accordion)', value: 'FAQPage' }
      ]
    },
    { id: 'name', label: 'Item Name / Brand', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'url', label: 'Canonical URL', type: 'text', defaultValue: 'https://banao-buzz.com' },
    { id: 'description', label: 'Description', type: 'text', defaultValue: 'Fast, deterministic browser tools running locally on your device.' }
  ],
  examples: [
    { label: 'SoftwareApplication snippet', values: { schemaType: 'SoftwareApplication', name: 'Banao Buzz', url: 'https://banao-buzz.com' } }
  ],
  run(inputs) {
    const type = String(inputs.schemaType || 'SoftwareApplication');
    const name = String(inputs.name || 'Banao Buzz');
    const url = String(inputs.url || 'https://banao-buzz.com');
    const desc = String(inputs.description || '');

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': type,
      name,
      url,
      description: desc,
      applicationCategory: type === 'SoftwareApplication' ? 'UtilitiesApplication' : undefined,
      operatingSystem: type === 'SoftwareApplication' ? 'All (Browser-Based)' : undefined
    };

    const snippet = `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;

    return {
      snippet,
      type,
      name
    };
  },
  present(output) {
    return {
      headline: `${output.type} JSON-LD Schema`,
      subheadline: `Rich snippet markup for "${output.name}"`,
      badge: output.type,
      details: [
        { label: 'Schema Type', value: output.type },
        { label: 'Target Entity', value: output.name }
      ],
      copyText: output.snippet
    };
  }
});
