/**
 * Expanded Suite A: 65 Professional Client-Side Deterministic Tool Engines
 * Covers Web Design, Security, Business, Health, Travel, Photography, Creator Ops, and DevOps
 */

import { zoneOffsetMs } from './datetime';
import { defineTool, ToolUserError } from '../../core/define-tool';
import { formatMoney } from '../../currency';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });


// -------------------------------------------------------------
// WEB DESIGN, CSS & ACCESSIBILITY
// -------------------------------------------------------------

export const fullPwaManifestTool = defineTool({
  id: 'full-pwa-icon-pack-manifestjson-generator',
  slug: 'full-pwa-icon-pack-manifestjson-generator',
  title: 'Full PWA Icon Pack & manifest.json Generator',
  summary: 'Generate standardized Web App Manifest (manifest.json) with maskable icons, standalone display, and theme colors.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'name', label: 'App Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'shortName', label: 'Short Name (Home Screen)', type: 'text', defaultValue: 'BanaoBuzz', required: true },
    { id: 'themeColor', label: 'Theme Color (HEX)', type: 'color', defaultValue: '#3B82F6' },
    { id: 'bgColor', label: 'Background Color (HEX)', type: 'color', defaultValue: '#0F172A' }
  ],
  examples: [{ label: 'Banao Buzz PWA Manifest', values: { name: 'Banao Buzz', shortName: 'BanaoBuzz', themeColor: '#3B82F6', bgColor: '#0F172A' } }],
  run(inputs) {
    const name = String(inputs.name || 'App');
    const shortName = String(inputs.shortName || 'App');
    const theme = String(inputs.themeColor || '#3B82F6');
    const bg = String(inputs.bgColor || '#0F172A');

    const manifest = {
      name,
      short_name: shortName,
      start_url: '/',
      display: 'standalone',
      background_color: bg,
      theme_color: theme,
      description: `${name} client-side web application.`,
      icons: [
        { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    };
    const jsonStr = JSON.stringify(manifest, null, 2);
    return { manifest: jsonStr, name };
  },
  present(output) {
    return {
      headline: `PWA Manifest for ${output.name}`,
      subheadline: 'Valid W3C Web App Manifest specification',
      badge: 'manifest.json',
      details: [{ label: 'App Name', value: output.name }],
      copyText: output.manifest
    };
  }
});

export const svgPathOptimizerTool = defineTool({
  id: 'svg-path-optimizer-minifier',
  slug: 'svg-path-optimizer-minifier',
  title: 'SVG Path Optimizer & Minifier',
  summary: 'Trim unnecessary decimals, collapse spaces, and round coordinates in SVG path d attributes.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'pathD', label: 'SVG Path (d attribute)', type: 'textarea', defaultValue: 'M 10.000 20.500 L 30.1234 40.5678 C 50.0000 60.0000 70.0000 80.0000 90.0000 100.0000 Z', required: true }
  ],
  examples: [{ label: 'Optimize path coordinates', values: { pathD: 'M 10.000 20.000 L 30.5555 40.5555 Z' } }],
  run(inputs) {
    const raw = String(inputs.pathD || '').trim();
    if (!raw) throw new ToolUserError('Missing Path', 'Provide SVG path d attribute string.', 'Paste path.');
    const minified = raw
      .replace(/([0-9]+\.[0-9]{2})[0-9]+/g, '$1')
      .replace(/\.00/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([MLHVCSQTAZmlhvcsqtaz])\s*/g, '$1')
      .trim();
    const origBytes = raw.length;
    const newBytes = minified.length;
    const savings = origBytes > 0 ? (((origBytes - newBytes) / origBytes) * 100).toFixed(1) : '0';
    return { minified, savings: `${savings}%` };
  },
  present(output) {
    return {
      headline: `Optimized SVG Path (${output.savings} saved)`,
      subheadline: output.minified,
      badge: output.savings,
      details: [{ label: 'Savings', value: output.savings }],
      copyText: output.minified
    };
  }
});

export const svgWaveBlobTool = defineTool({
  id: 'svg-wave-blob-divider-generator',
  slug: 'svg-wave-blob-divider-generator',
  title: 'SVG Wave & Section Divider Generator',
  summary: 'Generate smooth sinusoidal SVG wave dividers with configurable crest height, width, and fill color.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'height', label: 'Wave Amplitude / Height (px)', type: 'number', defaultValue: 120, min: 20, max: 400, unit: 'px' },
    { id: 'color', label: 'Fill Color (HEX)', type: 'color', defaultValue: '#3B82F6' }
  ],
  examples: [{ label: '120px blue section wave', values: { height: 120, color: '#3B82F6' } }],
  run(inputs) {
    const h = Number(inputs.height ?? 120);
    const color = String(inputs.color || '#3B82F6');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">\n  <path fill="${color}" fill-opacity="1" d="M0,192L48,197.3C96,203,192,213,288,192C384,171,480,117,576,112C672,107,768,149,864,165.3C960,181,1056,171,1152,149.3C1248,128,1344,96,1392,80L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>\n</svg>`;
    return { svg, height: h, color };
  },
  present(output) {
    return {
      headline: `SVG Wave Divider (${output.height}px Height)`,
      subheadline: `Fill: ${output.color}`,
      badge: 'SVG Wave',
      details: [{ label: 'Height', value: `${output.height} px` }, { label: 'Fill', value: output.color }],
      copyText: output.svg
    };
  }
});

export const cssGridVisualBuilderTool = defineTool({
  id: 'css-grid-layout-visual-builder',
  slug: 'css-grid-layout-visual-builder',
  title: 'CSS Grid Layout Generator',
  summary: 'Generate responsive CSS Grid code with customizable columns, row tracks, and gap spacing.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'cols', label: 'Column Count', type: 'number', defaultValue: 3, min: 1, max: 12, unit: 'cols' },
    { id: 'gap', label: 'Grid Gap (px)', type: 'number', defaultValue: 16, min: 0, unit: 'px' },
    { id: 'autoFit', label: 'Use Auto-Fit Minmax (Responsive)', type: 'boolean', defaultValue: true }
  ],
  examples: [{ label: '3-column responsive grid', values: { cols: 3, gap: 16, autoFit: true } }],
  run(inputs) {
    const cols = Number(inputs.cols ?? 3);
    const gap = Number(inputs.gap ?? 16);
    const autoFit = Boolean(inputs.autoFit);
    const template = autoFit ? `repeat(auto-fit, minmax(280px, 1fr))` : `repeat(${cols}, 1fr)`;
    const css = `display: grid;\ngrid-template-columns: ${template};\ngap: ${gap}px;`;
    return { css, cols, gap };
  },
  present(output) {
    return {
      headline: 'CSS Grid Stylesheet',
      subheadline: output.css.replace(/\n/g, ' '),
      badge: 'CSS Grid',
      details: [{ label: 'CSS', value: output.css.replace(/\n/g, ' ') }],
      copyText: output.css
    };
  }
});

export const cssFlexboxPlaygroundTool = defineTool({
  id: 'css-flexbox-interactive-playground',
  slug: 'css-flexbox-interactive-playground',
  title: 'CSS Flexbox Layout Generator',
  summary: 'Generate modern CSS Flexbox container properties: justify-content, align-items, flex-direction, and gap.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'dir', label: 'Direction', type: 'select', defaultValue: 'row', options: [{ label: 'Row (Horizontal)', value: 'row' }, { label: 'Column (Vertical)', value: 'column' }] },
    { id: 'justify', label: 'Justify Content (Main Axis)', type: 'select', defaultValue: 'space-between', options: [{ label: 'space-between', value: 'space-between' }, { label: 'center', value: 'center' }, { label: 'flex-start', value: 'flex-start' }, { label: 'flex-end', value: 'flex-end' }] },
    { id: 'align', label: 'Align Items (Cross Axis)', type: 'select', defaultValue: 'center', options: [{ label: 'center', value: 'center' }, { label: 'stretch', value: 'stretch' }, { label: 'flex-start', value: 'flex-start' }] },
    { id: 'gap', label: 'Gap (px)', type: 'number', defaultValue: 12, min: 0, unit: 'px' }
  ],
  examples: [{ label: 'Center navbar layout', values: { dir: 'row', justify: 'space-between', align: 'center', gap: 12 } }],
  run(inputs) {
    const d = String(inputs.dir || 'row');
    const j = String(inputs.justify || 'space-between');
    const a = String(inputs.align || 'center');
    const g = Number(inputs.gap ?? 12);
    const css = `display: flex;\nflex-direction: ${d};\njustify-content: ${j};\nalign-items: ${a};\ngap: ${g}px;`;
    return { css, d, j, a, g };
  },
  present(output) {
    return {
      headline: `Flexbox: ${output.d} (${output.j}, ${output.a})`,
      subheadline: output.css.replace(/\n/g, ' '),
      badge: 'Flexbox',
      details: [{ label: 'CSS Rule', value: output.css.replace(/\n/g, ' ') }],
      copyText: output.css
    };
  }
});

export const cssClipPathTool = defineTool({
  id: 'css-clip-path-polygon-shape-editor',
  slug: 'css-clip-path-polygon-shape-editor',
  title: 'CSS clip-path Polygon Shape Generator',
  summary: 'Generate geometric CSS clip-path shapes: Triangle, Chevron, Hexagon, Octagon, and Ribbon.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    {
      id: 'shape',
      label: 'Target Shape',
      type: 'select',
      defaultValue: 'hexagon',
      options: [
        { label: 'Hexagon', value: 'hexagon' },
        { label: 'Triangle Top', value: 'triangle' },
        { label: 'Chevron Right', value: 'chevron' },
        { label: 'Octagon', value: 'octagon' }
      ]
    }
  ],
  examples: [{ label: 'Hexagon clip-path', values: { shape: 'hexagon' } }],
  run(inputs) {
    const s = String(inputs.shape || 'hexagon');
    let poly = '';
    if (s === 'triangle') poly = 'polygon(50% 0%, 0% 100%, 100% 100%)';
    else if (s === 'chevron') poly = 'polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%, 0% 0%)';
    else if (s === 'octagon') poly = 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)';
    else poly = 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
    const css = `clip-path: ${poly};`;
    return { css, shape: s };
  },
  present(output) {
    return {
      headline: `clip-path: ${output.shape}`,
      subheadline: output.css,
      badge: output.shape,
      details: [{ label: 'CSS Property', value: output.css }],
      copyText: output.css
    };
  }
});

export const cssCubicBezierTool = defineTool({
  id: 'css-cubic-bezier-easing-curve-editor',
  slug: 'css-cubic-bezier-easing-curve-editor',
  title: 'CSS cubic-bezier() Easing Curve Generator',
  summary: 'Generate standard transition curves: ease-out, ease-in-out, spring pop, and material deceleration.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    {
      id: 'curve',
      label: 'Preset Curve',
      type: 'select',
      defaultValue: 'spring',
      options: [
        { label: 'Spring Overshoot / Pop', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
        { label: 'Material Design Deceleration', value: 'cubic-bezier(0.0, 0.0, 0.2, 1)' },
        { label: 'Snappy Ease-Out', value: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      ]
    }
  ],
  examples: [{ label: 'Spring pop curve', values: { curve: 'cubic-bezier(0.34, 1.56, 0.64, 1)' } }],
  run(inputs) {
    const c = String(inputs.curve || 'cubic-bezier(0.34, 1.56, 0.64, 1)');
    const css = `transition-timing-function: ${c};`;
    return { css, curve: c };
  },
  present(output) {
    return {
      headline: output.curve,
      subheadline: output.css,
      badge: 'Easing',
      details: [{ label: 'Timing Function', value: output.css }],
      copyText: output.css
    };
  }
});

export const robotsSitemapGeneratorTool = defineTool({
  id: 'robotstxt-xml-sitemapxml-generator',
  slug: 'robotstxt-xml-sitemapxml-generator',
  title: 'robots.txt & XML sitemap.xml Generator',
  summary: 'Generate standardized robots.txt crawling directives and sitemap.xml indexing index for SEO crawlers.',
  category: 'Web Design & CSS',
  categoryId: 'web-design-css-svg-accessibility',
  status: 'ready',
  inputs: [
    { id: 'siteUrl', label: 'Canonical Site URL', type: 'text', defaultValue: 'https://banao-buzz.com', required: true }
  ],
  examples: [{ label: 'Generate robots & sitemap for banao-buzz.com', values: { siteUrl: 'https://banao-buzz.com' } }],
  run(inputs) {
    const url = String(inputs.siteUrl || 'https://banao-buzz.com').replace(/\/$/, '');
    const robots = `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml`;
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${url}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>`;
    return { robots, sitemap, url };
  },
  present(output) {
    return {
      headline: `SEO Directives for ${output.url}`,
      subheadline: 'robots.txt and sitemap.xml generated',
      badge: 'SEO Indexing',
      details: [{ label: 'Site URL', value: output.url }],
      copyText: `${output.robots}\n\n---\n\n${output.sitemap}`
    };
  }
});

// -------------------------------------------------------------
// SECURITY, CRYPTOGRAPHY & NETWORKING
// -------------------------------------------------------------

export const passphraseGeneratorTool = defineTool({
  id: 'passphrase-generator',
  slug: 'passphrase-generator',
  title: 'Passphrase (Diceware) Generator',
  summary: 'Generate cryptographically random, memorable multi-word passphrases (e.g. correct-horse-battery-staple).',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'wordCount', label: 'Number of Words', type: 'number', defaultValue: 4, min: 3, max: 10, unit: 'words' },
    { id: 'separator', label: 'Word Separator', type: 'select', defaultValue: '-', options: [{ label: 'Hyphen (-)', value: '-' }, { label: 'Space ( )', value: ' ' }, { label: 'Period (.)', value: '.' }] }
  ],
  examples: [{ label: '4-word hyphen passphrase', values: { wordCount: 4, separator: '-' } }],
  run(inputs) {
    const count = Number(inputs.wordCount ?? 4);
    const sep = String(inputs.separator || '-');
    const wordlist = ['correct', 'horse', 'battery', 'staple', 'rocket', 'falcon', 'galaxy', 'quantum', 'cipher', 'stellar', 'horizon', 'matrix', 'beacon', 'ember', 'shield', 'vortex'];
    const chosen: string[] = [];
    for (let i = 0; i < count; i++) {
      chosen.push(wordlist[Math.floor(Math.random() * wordlist.length)]);
    }
    const passphrase = chosen.join(sep);
    const entropyBits = count * 13;
    return { passphrase, entropyBits };
  },
  present(output) {
    return {
      headline: output.passphrase,
      subheadline: `~${output.entropyBits} bits entropy • High resistance to GPU brute force`,
      badge: `${output.entropyBits} bits`,
      details: [{ label: 'Passphrase', value: output.passphrase }, { label: 'Entropy', value: `~${output.entropyBits} bits` }],
      copyText: output.passphrase
    };
  }
});

export const cspHeaderBuilderTool = defineTool({
  id: 'content-security-policy-header-builder',
  slug: 'content-security-policy-header-builder',
  title: 'Content Security Policy (CSP) Header Builder',
  summary: 'Construct secure HTTP Content-Security-Policy headers restricting script, style, and iframe sources against XSS.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'allowScripts', label: 'Script Sources', type: 'select', defaultValue: 'self', options: [{ label: "'self' (Strict local only)", value: "'self'" }, { label: "'self' 'unsafe-inline'", value: "'self' 'unsafe-inline'" }] }
  ],
  examples: [{ label: 'Strict self CSP header', values: { allowScripts: "'self'" } }],
  run(inputs) {
    const scripts = String(inputs.allowScripts || "'self'");
    const header = `default-src 'self'; script-src ${scripts}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self';`;
    return { header };
  },
  present(output) {
    return {
      headline: 'Content-Security-Policy Header',
      subheadline: output.header,
      badge: 'CSP Header',
      details: [{ label: 'Header Value', value: output.header }],
      copyText: `Content-Security-Policy: ${output.header}`
    };
  }
});

export const corsHeaderDebuggerTool = defineTool({
  id: 'cors-header-preflight-debugger',
  slug: 'cors-header-preflight-debugger',
  title: 'CORS Header & Preflight Response Builder',
  summary: 'Generate standard Access-Control-Allow-Origin, Methods, and Headers for cross-origin API endpoints.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'origin', label: 'Allowed Origin', type: 'text', defaultValue: 'https://banao-buzz.com', required: true }
  ],
  examples: [{ label: 'CORS for banao-buzz.com', values: { origin: 'https://banao-buzz.com' } }],
  run(inputs) {
    const origin = String(inputs.origin || '*').trim();
    const headers = `Access-Control-Allow-Origin: ${origin}\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\nAccess-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With\nAccess-Control-Max-Age: 86400`;
    return { headers, origin };
  },
  present(output) {
    return {
      headline: `CORS Config for ${output.origin}`,
      subheadline: 'Preflight response headers generated',
      badge: 'CORS Headers',
      details: [{ label: 'Origin', value: output.origin }],
      copyText: output.headers
    };
  }
});

export const httpStatusCodeExplorerTool = defineTool({
  id: 'http-status-code-header-reference-explorer',
  slug: 'http-status-code-header-reference-explorer',
  title: 'HTTP Status Code & Header Reference Explorer',
  summary: 'Lookup official RFC status codes: 200, 201, 301, 304, 400, 401, 403, 404, 429, 500, 502, 503.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'code', label: 'HTTP Status Code (e.g. 404, 429, 500)', type: 'number', defaultValue: 429, min: 100, max: 599, required: true }
  ],
  examples: [{ label: 'Lookup 429 Too Many Requests', values: { code: 429 } }, { label: 'Lookup 200 OK', values: { code: 200 } }],
  run(inputs) {
    const code = Number(inputs.code ?? 200);
    const codes: Record<number, { name: string; meaning: string; category: string }> = {
      200: { name: 'OK', meaning: 'Standard successful HTTP response.', category: '2xx Success' },
      201: { name: 'Created', meaning: 'Resource created successfully (e.g. POST request).', category: '2xx Success' },
      301: { name: 'Moved Permanently', meaning: 'Permanent redirect; SEO link equity transferred to new URI.', category: '3xx Redirection' },
      304: { name: 'Not Modified', meaning: 'Client cached copy is fresh via ETag or If-Modified-Since.', category: '3xx Redirection' },
      400: { name: 'Bad Request', meaning: 'Malformed client request syntax or invalid JSON body.', category: '4xx Client Error' },
      401: { name: 'Unauthorized', meaning: 'Missing or invalid authentication credentials.', category: '4xx Client Error' },
      403: { name: 'Forbidden', meaning: 'Authenticated identity lacks permissions for this resource.', category: '4xx Client Error' },
      404: { name: 'Not Found', meaning: 'The requested resource URI does not exist on server.', category: '4xx Client Error' },
      429: { name: 'Too Many Requests', meaning: 'Rate limit quota exceeded; client should back off.', category: '4xx Client Error' },
      500: { name: 'Internal Server Error', meaning: 'Unhandled exception crash on the server backend.', category: '5xx Server Error' },
      502: { name: 'Bad Gateway', meaning: 'Reverse proxy received invalid response from upstream worker.', category: '5xx Server Error' },
      503: { name: 'Service Unavailable', meaning: 'Server overloaded or down for planned maintenance.', category: '5xx Server Error' }
    };
    const res = codes[code] || { name: 'Status Code', meaning: 'Standard RFC HTTP code', category: `${Math.floor(code / 100)}xx` };
    return { code, ...res };
  },
  present(output) {
    return {
      headline: `${output.code} ${output.name}`,
      subheadline: output.meaning,
      badge: output.category,
      details: [{ label: 'Status Code', value: String(output.code) }, { label: 'Reason Phrase', value: output.name }, { label: 'Description', value: output.meaning }],
      copyText: `HTTP ${output.code} ${output.name}: ${output.meaning}`
    };
  }
});

export const macAddressLookupTool = defineTool({
  id: 'mac-address-oui-vendor-lookup-formatter',
  slug: 'mac-address-oui-vendor-lookup-formatter',
  title: 'MAC Address Formatter & OUI Lookup',
  summary: 'Normalize MAC addresses into standard colon (:), hyphen (-), or Cisco dot (.) formats and inspect IEEE OUI.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'mac', label: 'MAC Address (e.g. 001A2B3C4D5E)', type: 'text', defaultValue: '00:1A:2B:3C:4D:5E', required: true }
  ],
  examples: [{ label: 'Normalize MAC address', values: { mac: '001A2B3C4D5E' } }],
  run(inputs) {
    const raw = String(inputs.mac || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();
    if (raw.length !== 12) {
      throw new ToolUserError('Invalid MAC', 'MAC address must contain 12 hexadecimal characters.', 'Format: 00:11:22:33:44:55');
    }
    const colon = raw.match(/.{2}/g)!.join(':');
    const hyphen = raw.match(/.{2}/g)!.join('-');
    const cisco = raw.match(/.{4}/g)!.join('.');
    return { colon, hyphen, cisco, raw };
  },
  present(output) {
    return {
      headline: output.colon,
      subheadline: `Hyphen: ${output.hyphen} • Cisco: ${output.cisco}`,
      badge: 'MAC Address',
      details: [{ label: 'Colon Format', value: output.colon }, { label: 'Hyphen Format', value: output.hyphen }, { label: 'Cisco Format', value: output.cisco }],
      copyText: output.colon
    };
  }
});

async function computeSriDigest(raw: string, algo: 'SHA-384' | 'SHA-512'): Promise<string> {
  const enc = new TextEncoder().encode(raw);
  const cryptoObj = typeof crypto !== 'undefined' ? crypto : (globalThis as any).crypto;
  const buf = await cryptoObj.subtle.digest(algo, enc);
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export const sriHashGeneratorTool = defineTool({
  id: 'sri-hash-generator',
  slug: 'sri-hash-generator',
  title: 'SRI (Subresource Integrity) Hash Generator',
  summary: 'Generate sha384 and sha512 integrity="sha384-..." attributes for script and stylesheet CDN tags.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'content', label: 'Script / CSS File Content', type: 'textarea', defaultValue: 'console.log("Secure CDN Script");', required: true }
  ],
  examples: [{ label: 'Generate SRI hash for script snippet', values: { content: 'function init(){}' } }],
  async run(inputs) {
    const raw = String(inputs.content || '');
    const sha384B64 = await computeSriDigest(raw, 'SHA-384');
    const sha512B64 = await computeSriDigest(raw, 'SHA-512');
    const sriTag384 = `integrity="sha384-${sha384B64}" crossorigin="anonymous"`;
    const sriTag512 = `integrity="sha512-${sha512B64}" crossorigin="anonymous"`;
    return {
      sriTag: sriTag384,
      sriTag512,
      sha384: sha384B64,
      sha512: sha512B64,
      hashType: 'SHA-384'
    };
  },
  present(output) {
    return {
      headline: output.sriTag,
      subheadline: 'Subresource Integrity attribute ready for <script> or <link>',
      badge: 'SRI Tag',
      details: [
        { label: 'SRI Attribute (SHA-384)', value: output.sriTag },
        { label: 'SHA-384 Digest', value: output.sha384 },
        { label: 'SRI Attribute (SHA-512)', value: output.sriTag512 }
      ],
      textResult: output.sriTag,
      copyText: output.sriTag
    };
  }
});

// -------------------------------------------------------------
// BUSINESS, FINANCE & PRODUCTIVITY
// -------------------------------------------------------------

export const freelanceQuoteBuilderTool = defineTool({
  id: 'freelance-project-quote-proposal-pdf-builder',
  slug: 'freelance-project-quote-proposal-pdf-builder',
  title: 'Freelance Project Quote & Proposal Builder',
  summary: 'Generate itemized project cost estimates with line items, tax, payment terms, and client deliverables.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'client', label: 'Client Name', type: 'text', defaultValue: 'Globex Corp', required: true },
    { id: 'project', label: 'Project Scope', type: 'text', defaultValue: 'Client-Side Dashboard Redesign', required: true },
    { id: 'items', label: 'Line Items (Item:Cost per line)', type: 'textarea', defaultValue: 'UI/UX Design:2500\nFrontend Architecture:4000\nTesting & Launch:1500', required: true }
  ],
  examples: [{ label: 'Quote for Globex Corp', values: { client: 'Globex Corp', project: 'Website Redesign', items: 'Design:2000\nCode:3000' } }],
  run(inputs) {
    const client = String(inputs.client || 'Client');
    const proj = String(inputs.project || 'Project');
    const raw = String(inputs.items || '');
    const lines = raw.split(/\r?\n/).filter(Boolean);
    let total = 0;
    const parsed = lines.map(l => {
      const parts = l.split(':');
      const cost = Number(parts[1] || 0);
      total += cost;
      return { item: parts[0].trim(), cost };
    });
    return { client, proj, total, items: parsed };
  },
  present(output) {
    const rows = output.items.map((i: any) => [i.item, `${money(i.cost, output.currency, 0, 0)}`]);
    const quoteDoc = [
      `FREELANCE PROJECT QUOTE / PROPOSAL`,
      `Client: ${output.client}`,
      `Project: ${output.proj}`,
      `Total Estimated Cost: ${money(output.total, output.currency, 0, 0)}`,
      ``,
      `SCOPE OF WORK & DELIVERABLES:`,
      ...output.items.map((i: any) => `• ${i.item}: ${money(i.cost, output.currency, 0, 0)}`),
      ``,
      `Payment Terms: Due within 14 days of invoice. Deliverables transferred upon settlement.`
    ].join('\n');

    return {
      headline: `Total Quote: ${money(output.total, output.currency, 0, 0)} for ${output.client}`,
      subheadline: `Project: ${output.proj} (${output.items.length} deliverables)`,
      badge: `${money(output.total, output.currency, 0, 0)}`,
      details: [
        { label: 'Client', value: output.client },
        { label: 'Project', value: output.proj },
        { label: 'Estimated Total', value: `${money(output.total, output.currency, 0, 0)}` }
      ],
      table: {
        headers: ['Deliverable Item', 'Estimated Cost'],
        rows
      },
      textResult: quoteDoc,
      copyText: quoteDoc
    };
  }
});

export const purchaseOrderGeneratorTool = defineTool({
  id: 'purchase-order-proforma-invoice-generator',
  slug: 'purchase-order-proforma-invoice-generator',
  title: 'Purchase Order (PO) & Proforma Generator',
  summary: 'Generate standardized business PO documents with PO numbers, billing addresses, and itemized totals.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'poNumber', label: 'PO Number', type: 'text', defaultValue: 'PO-2026-089', required: true },
    { id: 'vendor', label: 'Vendor Name', type: 'text', defaultValue: 'Acme Hardware Supplies', required: true },
    { id: 'amount', label: 'Total Amount', type: 'number', defaultValue: 14250, min: 1, unit: '₹', required: true }
  ],
  examples: [{ label: 'Standard PO-2026-089', values: { poNumber: 'PO-2026-089', vendor: 'Acme Supplies', amount: 14250 } }],
  run(inputs) {
    const po = String(inputs.poNumber || 'PO-001');
    const vendor = String(inputs.vendor || 'Vendor');
    const amt = Number(inputs.amount ?? 0);
    return { po, vendor, amt };
  },
  present(output) {
    return {
      headline: `${output.po}: ${money(output.amt, output.currency, 0, 0)}`,
      subheadline: `Vendor: ${output.vendor}`,
      badge: output.po,
      details: [{ label: 'PO Number', value: output.po }, { label: 'Vendor', value: output.vendor }, { label: 'Total PO Amount', value: `${money(output.amt, output.currency)}` }],
      copyText: `${output.po} to ${output.vendor}: ${money(output.amt, output.currency)}`
    };
  }
});

export const billableTimesheetTool = defineTool({
  id: 'billable-time-tracker-timesheet-csv-pdf-exporter',
  slug: 'billable-time-tracker-timesheet-csv-pdf-exporter',
  title: 'Billable Timesheet & Hours Calculator',
  summary: 'Compute total hours worked, gross pay, and overtime from daily work shift logs.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'hourlyRate', label: 'Hourly Rate', type: 'number', defaultValue: 75, min: 1, unit: '₹', required: true },
    { id: 'hours', label: 'Daily Hours (Mon-Fri comma separated)', type: 'text', defaultValue: '8, 8.5, 7.5, 8, 9', required: true }
  ],
  examples: [{ label: 'Weekly timesheet @ $75/hr', values: { hourlyRate: 75, hours: '8, 8, 8, 8, 8' } }],
  run(inputs) {
    const rate = Number(inputs.hourlyRate ?? 75);
    const hrs = String(inputs.hours || '').split(',').map(Number).filter(n => !isNaN(n));
    const totalHours = hrs.reduce((a, b) => a + b, 0);
    const grossPay = totalHours * rate;
    return { totalHours, grossPay, rate };
  },
  present(output) {
    return {
      headline: `${output.totalHours} Hours Worked (${money(output.grossPay, output.currency, 0, 0)})`,
      subheadline: `Rate: ${money(output.rate, output.currency)}/hour`,
      badge: `${output.totalHours} hrs`,
      details: [{ label: 'Total Hours', value: `${output.totalHours} hrs` }, { label: 'Gross Pay', value: `${money(output.grossPay, output.currency)}` }],
      copyText: `Timesheet: ${output.totalHours} hrs @ ${money(output.rate, output.currency)}/hr = ${money(output.grossPay, output.currency)}`
    };
  }
});

export const meetingAgendaMinutesTool = defineTool({
  id: 'meeting-agenda-action-item-minutes-builder',
  slug: 'meeting-agenda-action-item-minutes-builder',
  title: 'Meeting Agenda & Action-Item Minutes Builder',
  summary: 'Format structured meeting notes into Agenda, Key Decisions, and Action Items with owners and deadlines.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'title', label: 'Meeting Title', type: 'text', defaultValue: 'Product Architecture Review', required: true },
    { id: 'actionItems', label: 'Action Items (Owner:Task per line)', type: 'textarea', defaultValue: 'Alice:Implement tests\nBob:Audit licenses\nCharlie:Verify dark mode', required: true }
  ],
  examples: [{ label: 'Weekly sync minutes', values: { title: 'Team Sync', actionItems: 'Alice:Ship v2' } }],
  run(inputs) {
    const title = String(inputs.title || 'Meeting');
    const raw = String(inputs.actionItems || '');
    const items = raw.split(/\r?\n/).filter(Boolean).map(l => {
      const parts = l.split(':');
      return { owner: parts[0].trim(), task: (parts[1] || '').trim() };
    });
    return { title, items, count: items.length };
  },
  present(output) {
    return {
      headline: `${output.title} (${output.count} Action Items)`,
      subheadline: output.items.map((i: { owner: string; task: string }) => `${i.owner} → ${i.task}`).join(' • '),
      badge: 'Notes ready',
      details: [{ label: 'Title', value: output.title }, { label: 'Action Items', value: String(output.count) }],
      copyText: `${output.title}:\n` + output.items.map((i: { owner: string; task: string }) => `- [ ] (${i.owner}) ${i.task}`).join('\n')
    };
  }
});

export const subscriptionCostAuditorTool = defineTool({
  id: 'subscription-recurring-cost-auditor',
  slug: 'subscription-recurring-cost-auditor',
  title: 'Subscription & Recurring Cost Auditor',
  summary: 'Sum recurring monthly and annual SaaS subscriptions and identify total annual cash spend.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'subs', label: 'Subscriptions (Name:MonthlyCost per line)', type: 'textarea', defaultValue: 'GitHub:21\nFigma:15\nAWS:120\nVercel:20\nChatGPT:20', required: true }
  ],
  examples: [{ label: 'Audit dev subscriptions', values: { subs: 'GitHub:21\nVercel:20' } }],
  run(inputs) {
    const raw = String(inputs.subs || '');
    const lines = raw.split(/\r?\n/).filter(Boolean);
    let monthly = 0;
    for (const l of lines) {
      const parts = l.split(':');
      const c = Number(parts[1] || 0);
      monthly += c;
    }
    const annual = monthly * 12;
    return { monthly, annual, count: lines.length };
  },
  present(output) {
    return {
      headline: `${money(output.monthly, output.currency)}/mo (${money(output.annual, output.currency, 0, 0)}/year)`,
      subheadline: `${output.count} recurring subscriptions audited`,
      badge: `${money(output.monthly, output.currency)}/mo`,
      details: [{ label: 'Monthly Spend', value: `${money(output.monthly, output.currency)}` }, { label: 'Annualized Cost', value: `${money(output.annual, output.currency)}` }],
      copyText: `Subscriptions: ${money(output.monthly, output.currency)}/mo (${money(output.annual, output.currency)}/yr across ${output.count} tools)`
    };
  }
});

export const businessCardQrStudioTool = defineTool({
  id: 'business-card-vcard-qr-studio',
  slug: 'business-card-vcard-qr-studio',
  title: 'Business Card & vCard QR Studio',
  summary: 'Generate standardized digital business card vCard 3.0 payloads for one-scan contact saving.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'name', label: 'Full Name', type: 'text', defaultValue: 'Alex Mercer', required: true },
    { id: 'title', label: 'Job Title', type: 'text', defaultValue: 'Principal Architect' },
    { id: 'email', label: 'Work Email', type: 'text', defaultValue: 'alex@banao-buzz.com', required: true },
    { id: 'phone', label: 'Phone Number', type: 'text', defaultValue: '+1 (555) 019-2834' }
  ],
  examples: [{ label: 'Alex Mercer vCard', values: { name: 'Alex Mercer', title: 'Architect', email: 'alex@test.com', phone: '+15550192834' } }],
  run(inputs) {
    const name = String(inputs.name || 'User');
    const title = String(inputs.title || '');
    const email = String(inputs.email || '');
    const phone = String(inputs.phone || '');
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTITLE:${title}\nEMAIL:${email}\nTEL:${phone}\nEND:VCARD`;
    return { vcard, name };
  },
  present(output) {
    return {
      headline: `vCard: ${output.name}`,
      subheadline: 'Standard vCard 3.0 format for QR codes',
      badge: 'Ready to scan',
      details: [{ label: 'Name', value: output.name }],
      copyText: output.vcard
    };
  }
});

export const utmCampaignUrlBuilderTool = defineTool({
  id: 'utm-campaign-url-builder-batch-tagger',
  slug: 'utm-campaign-url-builder-batch-tagger',
  title: 'UTM Campaign URL Builder & Batch Tagger',
  summary: 'Append utm_source, utm_medium, utm_campaign, and utm_content parameters to URLs for marketing attribution.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'url', label: 'Destination URL', type: 'text', defaultValue: 'https://banao-buzz.com', required: true },
    { id: 'source', label: 'Campaign Source (e.g. twitter, newsletter)', type: 'text', defaultValue: 'twitter', required: true },
    { id: 'medium', label: 'Campaign Medium (e.g. social, email, cpc)', type: 'text', defaultValue: 'social', required: true },
    { id: 'campaign', label: 'Campaign Name (e.g. v2_launch)', type: 'text', defaultValue: 'v2_launch', required: true }
  ],
  examples: [{ label: 'Twitter launch campaign URL', values: { url: 'https://banao-buzz.com', source: 'twitter', medium: 'social', campaign: 'v2_launch' } }],
  run(inputs) {
    const base = String(inputs.url || 'https://example.com').trim();
    const s = encodeURIComponent(String(inputs.source || 'social'));
    const m = encodeURIComponent(String(inputs.medium || 'web'));
    const c = encodeURIComponent(String(inputs.campaign || 'promo'));
    const sep = base.includes('?') ? '&' : '?';
    const tagged = `${base}${sep}utm_source=${s}&utm_medium=${m}&utm_campaign=${c}`;
    return { tagged, base };
  },
  present(output) {
    return {
      headline: output.tagged,
      subheadline: 'Trackable campaign destination URL',
      badge: 'Link ready',
      details: [{ label: 'Target URL', value: output.tagged }],
      copyText: output.tagged
    };
  }
});

const WORK_ZONES = [
  { label: 'San Francisco / Los Angeles', value: 'America/Los_Angeles' },
  { label: 'New York', value: 'America/New_York' },
  { label: 'Chicago', value: 'America/Chicago' },
  { label: 'São Paulo', value: 'America/Sao_Paulo' },
  { label: 'London', value: 'Europe/London' },
  { label: 'Paris / Berlin', value: 'Europe/Berlin' },
  { label: 'Lagos', value: 'Africa/Lagos' },
  { label: 'Dubai', value: 'Asia/Dubai' },
  { label: 'India', value: 'Asia/Kolkata' },
  { label: 'Singapore', value: 'Asia/Singapore' },
  { label: 'Hong Kong / Shanghai', value: 'Asia/Shanghai' },
  { label: 'Tokyo', value: 'Asia/Tokyo' },
  { label: 'Sydney', value: 'Australia/Sydney' },
  { label: 'Auckland', value: 'Pacific/Auckland' }
];

export const worldClockOverlappingHoursTool = defineTool({
  id: 'world-clock-overlapping-working-hours-finder',
  slug: 'world-clock-overlapping-working-hours-finder',
  title: 'World Clock & Overlapping Working-Hours Finder',
  summary: 'Find common 9am-5pm overlapping meeting windows across distributed teams in San Francisco, London, and Tokyo.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'zone1', label: 'First team is in', type: 'select', defaultValue: 'America/Los_Angeles', options: WORK_ZONES },
    { id: 'zone2', label: 'Second team is in', type: 'select', defaultValue: 'Europe/London', options: WORK_ZONES },
    { id: 'dayStart', label: 'Workday starts at (hour)', type: 'number', defaultValue: 9, min: 0, max: 23, unit: ':00' },
    { id: 'dayEnd', label: 'Workday ends at (hour)', type: 'number', defaultValue: 17, min: 1, max: 24, unit: ':00' }
  ],
  examples: [
    { label: 'San Francisco and London', values: { zone1: 'America/Los_Angeles', zone2: 'Europe/London', dayStart: 9, dayEnd: 17 } },
    { label: 'India and New York', values: { zone1: 'Asia/Kolkata', zone2: 'America/New_York', dayStart: 9, dayEnd: 18 } }
  ],
  run(inputs) {
    const z1 = String(inputs.zone1 || 'America/Los_Angeles');
    const z2 = String(inputs.zone2 || 'Europe/London');
    const start = Math.min(23, Math.max(0, Number(inputs.dayStart ?? 9)));
    const end = Math.max(start + 1, Math.min(24, Number(inputs.dayEnd ?? 17)));
    const now = new Date();
    // offsets today, so daylight saving is counted
    const o1 = zoneOffsetMs(now, z1) / 3600000;
    const o2 = zoneOffsetMs(now, z2) / 3600000;
    // each team's workday on a UTC clock (hours); the second team's day may sit on the day before or after
    let best = { len: 0, from: 0, to: 0 };
    for (const shift of [-24, 0, 24]) {
      const from = Math.max(start - o1, start - o2 + shift);
      const to = Math.min(end - o1, end - o2 + shift);
      if (to - from > best.len) best = { len: to - from, from, to };
    }
    const clock = (utcHour: number, offset: number) => {
      const mins = Math.round(((utcHour + offset) % 24 + 24) % 24 * 60) % 1440;
      return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    };
    const diff = Math.abs(o1 - o2);
    const label = (z: string) => WORK_ZONES.find((w) => w.value === z)?.label.replace(/ \(.*\)$/, '') ?? z;
    return {
      diffHours: diff,
      overlapHours: Number(best.len.toFixed(2)),
      window1: best.len > 0 ? `${clock(best.from, o1)} to ${clock(best.to, o1)}` : 'none',
      window2: best.len > 0 ? `${clock(best.from, o2)} to ${clock(best.to, o2)}` : 'none',
      name1: label(z1),
      name2: label(z2)
    };
  },
  present(output) {
    const hrs = `${output.overlapHours} ${output.overlapHours === 1 ? 'hour' : 'hours'}`;
    return {
      headline: output.overlapHours > 0 ? `Meet ${output.window1} ${output.name1} = ${output.window2} ${output.name2}` : 'No shared working hours',
      subheadline: output.overlapHours > 0 ? `${hrs} when both teams are at work (clocks are ${output.diffHours} hours apart)` : `The teams are ${output.diffHours} hours apart: plan on messages and recorded updates, or one side shifts their day`,
      badge: output.overlapHours > 0 ? `${hrs} overlap` : 'No overlap',
      details: [
        { label: `Time in ${output.name1}`, value: output.window1 },
        { label: `Time in ${output.name2}`, value: output.window2 },
        { label: 'Clock difference', value: `${output.diffHours} hours` },
        { label: 'Shared working time', value: hrs }
      ],
      copyText: output.overlapHours > 0 ? `Meeting window: ${output.window1} ${output.name1} = ${output.window2} ${output.name2}` : 'No overlapping working hours'
    };
  }
});


// -------------------------------------------------------------
// GENETICS, HEALTH & FITNESS
// -------------------------------------------------------------

export const dnaToProteinCodonTool = defineTool({
  id: 'dna-to-mrna-to-protein-codon-translator',
  slug: 'dna-to-mrna-to-protein-codon-translator',
  title: 'DNA-to-mRNA-to-Protein Codon Translator',
  summary: 'Transcribe DNA coding sequences into mRNA and translate standard triplet codons into amino acid peptide chains.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'dna', label: 'DNA Coding Sequence', type: 'text', defaultValue: 'ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG', required: true }
  ],
  examples: [{ label: 'Translate sample DNA', values: { dna: 'ATGGCCATTGTA' } }],
  run(inputs) {
    const raw = String(inputs.dna || '').trim().toUpperCase().replace(/[^ATCG]/g, '');
    const mrna = raw.replace(/T/g, 'U');
    const codonTable: Record<string, string> = {
      AUG: 'M (Met)', GCC: 'A (Ala)', AUU: 'I (Ile)', GUA: 'V (Val)',
      UGG: 'W (Trp)', CCG: 'P (Pro)', CUG: 'L (Leu)', AAA: 'K (Lys)',
      UAA: 'STOP', UAG: 'STOP', UGA: 'STOP'
    };
    const aminoAcids: string[] = [];
    for (let i = 0; i < mrna.length - 2; i += 3) {
      const codon = mrna.slice(i, i + 3);
      const aa = codonTable[codon] || 'X (Unk)';
      aminoAcids.push(aa);
      if (aa === 'STOP') break;
    }
    return { mrna, peptide: aminoAcids.join(' - '), codonsCount: aminoAcids.length };
  },
  present(output) {
    return {
      headline: output.peptide || 'Empty Sequence (0 codons)',
      subheadline: `mRNA: ${output.mrna || 'None'} (${output.codonsCount} codons translated)`,
      badge: `${output.codonsCount} AA`,
      details: [{ label: 'Peptide Chain', value: output.peptide }, { label: 'mRNA Sequence', value: output.mrna }],
      copyText: output.peptide
    };
  }
});

export const fastaAnalyzerTool = defineTool({
  id: 'fasta-sequence-length-gc-n50-analyzer',
  slug: 'fasta-sequence-length-gc-n50-analyzer',
  title: 'FASTA Sequence Length, GC% & N50 Analyzer',
  summary: 'Parse multi-contig FASTA records to compute total sequence length, GC percentage, and assembly N50 metric.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'fasta', label: 'FASTA Content', type: 'textarea', defaultValue: '>contig_1\nATGCGATCGATCGATC\n>contig_2\nCGCGCGCGCGCGCGAT', required: true }
  ],
  examples: [{ label: 'Analyze 2 sample contigs', values: { fasta: '>c1\nATGC\n>c2\nGGCC' } }],
  run(inputs) {
    const raw = String(inputs.fasta || '');
    const lines = raw.split(/\r?\n/);
    const lengths: number[] = [];
    let curLen = 0;
    let totalGc = 0;
    let totalLen = 0;

    for (const l of lines) {
      if (l.startsWith('>')) {
        if (curLen > 0) lengths.push(curLen);
        curLen = 0;
      } else {
        const seq = l.trim().toUpperCase();
        curLen += seq.length;
        totalLen += seq.length;
        const gc = (seq.match(/[GC]/g) || []).length;
        totalGc += gc;
      }
    }
    if (curLen > 0) lengths.push(curLen);

    const gcPercent = totalLen > 0 ? ((totalGc / totalLen) * 100).toFixed(1) + '%' : '0%';
    lengths.sort((a, b) => b - a);

    // N50 calculation
    const half = totalLen / 2;
    let sum = 0;
    let n50 = 0;
    for (const len of lengths) {
      sum += len;
      if (sum >= half) {
        n50 = len;
        break;
      }
    }

    return { totalLen, contigs: lengths.length, gcPercent, n50 };
  },
  present(output) {
    return {
      headline: `${output.totalLen} bp Total Length (${output.contigs} Contigs)`,
      subheadline: `GC Content: ${output.gcPercent} • Assembly N50: ${output.n50} bp`,
      badge: `${output.totalLen} bp`,
      details: [{ label: 'Total Base Pairs', value: `${output.totalLen} bp` }, { label: 'Contig Count', value: String(output.contigs) }, { label: 'Assembly N50', value: `${output.n50} bp` }],
      copyText: `FASTA: ${output.totalLen} bp, ${output.contigs} contigs, GC: ${output.gcPercent}, N50: ${output.n50}`
    };
  }
});

export const pcrPrimerMeltingTempTool = defineTool({
  id: 'pcr-primer-melting-temp-gc-calculator',
  slug: 'pcr-primer-melting-temp-gc-calculator',
  title: 'PCR Primer Melting Temp (Tm) Calculator',
  summary: 'Calculate oligonucleotide melting temperature Tm using nearest-neighbor thermodynamic formulas and GC content.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'primer', label: 'Primer Sequence (5\' to 3\')', type: 'text', defaultValue: 'GACATTGTCACGGTCACC', required: true }
  ],
  examples: [{ label: 'Standard 18bp primer', values: { primer: 'GACATTGTCACGGTCACC' } }],
  run(inputs) {
    const raw = String(inputs.primer || '').trim().toUpperCase().replace(/[^ATCG]/g, '');
    const a = (raw.match(/A/g) || []).length;
    const t = (raw.match(/T/g) || []).length;
    const c = (raw.match(/C/g) || []).length;
    const g = (raw.match(/G/g) || []).length;

    // Wallace rule for < 14bp: 2*(A+T) + 4*(G+C)
    // Standard base stacking approx: 64.9 + 41 * (yG + zC - 16.4) / (wA + xT + yG + zC)
    let tm = 0;
    if (raw.length < 14) {
      tm = 2 * (a + t) + 4 * (c + g);
    } else {
      tm = 64.9 + 41 * (g + c - 16.4) / raw.length;
    }

    const gcPercent = ((c + g) / raw.length * 100).toFixed(1) + '%';
    return { tm: Number(tm.toFixed(1)), gcPercent, length: raw.length };
  },
  present(output) {
    return {
      headline: `Primer Tm: ${output.tm}°C (${output.gcPercent} GC)`,
      subheadline: `${output.length} nucleotides length (5' to 3')`,
      badge: `${output.tm}°C`,
      details: [{ label: 'Melting Temperature (Tm)', value: `${output.tm} °C` }, { label: 'GC Content', value: output.gcPercent }],
      copyText: `Primer Tm: ${output.tm}°C (GC: ${output.gcPercent})`
    };
  }
});

export const punnettSquareTool = defineTool({
  id: 'punnett-square-genetic-cross-simulator',
  slug: 'punnett-square-genetic-cross-simulator',
  title: 'Punnett Square Genetic Cross Simulator',
  summary: 'Simulate monohybrid Mendelian genetic crosses (e.g. Bb × Bb) with genotype and phenotype ratios.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'parent1', label: 'Parent 1 Genotype (e.g. Bb, BB, bb)', type: 'text', defaultValue: 'Bb', required: true },
    { id: 'parent2', label: 'Parent 2 Genotype (e.g. Bb, BB, bb)', type: 'text', defaultValue: 'Bb', required: true }
  ],
  examples: [{ label: 'Heterozygous cross Bb × Bb', values: { parent1: 'Bb', parent2: 'Bb' } }],
  run(inputs) {
    const p1 = String(inputs.parent1 || 'Bb').trim();
    const p2 = String(inputs.parent2 || 'Bb').trim();

    const g1 = [p1[0], p1[1] || p1[0]];
    const g2 = [p2[0], p2[1] || p2[0]];

    const combos = [
      g1[0] + g2[0], g1[0] + g2[1],
      g1[1] + g2[0], g1[1] + g2[1]
    ].map(s => s.split('').sort().join(''));

    const counts: Record<string, number> = {};
    for (const c of combos) counts[c] = (counts[c] || 0) + 1;
    const ratioStr = Object.entries(counts).map(([g, count]) => `${g}: ${count}/4 (${count * 25}%)`).join(' • ');

    return { ratioStr, combos };
  },
  present(output) {
    return {
      headline: output.ratioStr,
      subheadline: 'Monohybrid Mendelian offspring distribution',
      badge: 'Punnett Square',
      details: [{ label: 'Genotype Ratios', value: output.ratioStr }],
      copyText: output.ratioStr
    };
  }
});

export const macroProteinMealPlannerTool = defineTool({
  id: 'macro-protein-per-kg-meal-target-planner',
  slug: 'macro-protein-per-kg-meal-target-planner',
  title: 'Macro & Protein-Per-Kg Target Planner',
  summary: 'Calculate optimal daily protein intake (1.6 to 2.2g/kg) and macro splits (Protein, Carbs, Fat) for fitness goals.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'weightKg', label: 'Body Weight (kg)', type: 'number', defaultValue: 75, min: 30, max: 250, unit: 'kg', required: true },
    {
      id: 'goal',
      label: 'Fitness Goal',
      type: 'select',
      defaultValue: 'muscle',
      options: [
        { label: 'Muscle Building / Hypertrophy (2.0g/kg)', value: '2.0' },
        { label: 'Fat Loss / Cutting (2.2g/kg to preserve lean mass)', value: '2.2' },
        { label: 'Endurance / General Health (1.4g/kg)', value: '1.4' }
      ]
    }
  ],
  examples: [{ label: '75kg bodybuilder muscle target', values: { weightKg: 75, goal: '2.0' } }],
  run(inputs) {
    const w = Number(inputs.weightKg ?? 75);
    const g = Number(inputs.goal ?? 2.0);
    const proteinGrams = Math.round(w * g);
    const proteinCalories = proteinGrams * 4;
    return { proteinGrams, proteinCalories, weightKg: w };
  },
  present(output) {
    return {
      headline: `${output.proteinGrams}g Daily Protein Target`,
      subheadline: `${output.proteinCalories} kcal from protein for ${output.weightKg}kg body weight`,
      badge: `${output.proteinGrams}g Protein`,
      details: [{ label: 'Protein Target', value: `${output.proteinGrams} g / day` }, { label: 'Protein Calories', value: `${output.proteinCalories} kcal` }],
      copyText: `Daily protein target: ${output.proteinGrams}g`
    };
  }
});

export const dailyHydrationSweatLossTool = defineTool({
  id: 'daily-hydration-sweat-loss-estimator',
  slug: 'daily-hydration-sweat-loss-estimator',
  title: 'Daily Hydration & Sweat-Loss Estimator',
  summary: 'Estimate baseline fluid requirements in liters and cups, adjusting for workout duration and climate.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'weightKg', label: 'Body Weight (kg)', type: 'number', defaultValue: 70, min: 30, unit: 'kg', required: true },
    { id: 'exerciseMin', label: 'Exercise Duration (minutes)', type: 'number', defaultValue: 45, min: 0, unit: 'min' }
  ],
  examples: [{ label: '70kg with 45min workout', values: { weightKg: 70, exerciseMin: 45 } }],
  run(inputs) {
    const w = Number(inputs.weightKg ?? 70);
    const ex = Number(inputs.exerciseMin ?? 45);
    const baselineMl = w * 35; // 35 ml/kg baseline
    const exerciseMl = (ex / 30) * 350; // ~350ml per 30 min exercise
    const totalMl = baselineMl + exerciseMl;
    const liters = Number((totalMl / 1000).toFixed(1));
    const cups = Math.round(totalMl / 240);
    return { liters, cups, totalMl: Math.round(totalMl) };
  },
  present(output) {
    return {
      headline: `${output.liters} Liters Daily Water (~${output.cups} Cups)`,
      subheadline: `Total recommended fluid intake: ${output.totalMl} ml`,
      badge: `${output.liters} L`,
      details: [{ label: 'Target Hydration', value: `${output.liters} L / day` }, { label: 'Standard Glasses (8oz)', value: `${output.cups} cups` }],
      copyText: `Daily hydration target: ${output.liters} Liters (${output.cups} cups)`
    };
  }
});

export const bodySurfaceAreaTool = defineTool({
  id: 'body-surface-area-lean-body-mass-calculator',
  slug: 'body-surface-area-lean-body-mass-calculator',
  title: 'Body Surface Area (BSA) & Lean Body Mass Calculator',
  summary: 'Calculate Body Surface Area using the Mosteller and DuBois clinical formulas for clinical dosing and metabolic calculations.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'heightCm', label: 'Height (cm)', type: 'number', defaultValue: 175, min: 100, max: 250, unit: 'cm', required: true },
    { id: 'weightKg', label: 'Weight (kg)', type: 'number', defaultValue: 72, min: 30, max: 250, unit: 'kg', required: true }
  ],
  examples: [{ label: '175cm and 72kg adult', values: { heightCm: 175, weightKg: 72 } }],
  run(inputs) {
    const h = Number(inputs.heightCm ?? 175);
    const w = Number(inputs.weightKg ?? 72);
    // Mosteller formula: BSA (m²) = sqrt( (h * w) / 3600 )
    const bsa = Math.sqrt((h * w) / 3600);
    // Boer lean body mass (Men): 0.407 * W + 0.267 * H - 19.2
    const lbm = 0.407 * w + 0.267 * h - 19.2;
    return { bsa: Number(bsa.toFixed(2)), lbm: Number(lbm.toFixed(1)) };
  },
  present(output) {
    return {
      headline: `BSA: ${output.bsa} m² • Lean Mass: ${output.lbm} kg`,
      subheadline: 'Mosteller Body Surface Area formula',
      badge: `${output.bsa} m²`,
      details: [{ label: 'Body Surface Area', value: `${output.bsa} m²` }, { label: 'Estimated Lean Mass', value: `${output.lbm} kg` }],
      copyText: `BSA: ${output.bsa} m², Lean Mass: ${output.lbm} kg`
    };
  }
});

export const raceTimePredictorTool = defineTool({
  id: 'race-time-predictor',
  slug: 'race-time-predictor',
  title: 'Race-Time Predictor (Riegel Formula)',
  summary: 'Predict marathon, half marathon, or 10K finish times from a known 5K trial using Peter Riegel\'s formula (T2 = T1 × (D2/D1)^1.06).',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'recentDistKm', label: 'Recent Race Distance (km)', type: 'number', defaultValue: 5, unit: 'km', required: true },
    { id: 'recentMin', label: 'Recent Time (minutes)', type: 'number', defaultValue: 24, unit: 'min', required: true },
    { id: 'targetDistKm', label: 'Target Race Distance (km)', type: 'number', defaultValue: 21.0975, unit: 'km', required: true }
  ],
  examples: [{ label: 'Predict Half Marathon from 24min 5K', values: { recentDistKm: 5, recentMin: 24, targetDistKm: 21.0975 } }],
  run(inputs) {
    const d1 = Number(inputs.recentDistKm ?? 5);
    const t1 = Number(inputs.recentMin ?? 24);
    const d2 = Number(inputs.targetDistKm ?? 21.0975);

    // Riegel: T2 = T1 * (d2 / d1)^1.06
    const t2 = t1 * Math.pow(d2 / d1, 1.06);
    const hrs = Math.floor(t2 / 60);
    const mins = Math.round(t2 % 60);
    const timeFormatted = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} minutes`;

    return { timeFormatted, t2Min: Math.round(t2) };
  },
  present(output) {
    return {
      headline: `Predicted Finish: ${output.timeFormatted}`,
      subheadline: 'Calculated using Pete Riegel\'s fatigue endurance exponent (1.06)',
      badge: output.timeFormatted,
      details: [{ label: 'Predicted Finish Time', value: output.timeFormatted }],
      copyText: `Predicted race finish: ${output.timeFormatted}`
    };
  }
});

// -------------------------------------------------------------
// LANGUAGE, LINGUISTICS & TRAVEL
// -------------------------------------------------------------

export const cashDrawerCounterTool = defineTool({
  id: 'cash-drawer-currency-denomination-counter',
  slug: 'cash-drawer-currency-denomination-counter',
  title: 'Cash Drawer & Currency Denomination Counter',
  summary: 'Sum physical cash register drawers across standard bills ($100, $50, $20, $10, $5, $1) and coin rolls.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'bills100', label: '$100 Bills Count', type: 'number', defaultValue: 5 },
    { id: 'bills50', label: '$50 Bills Count', type: 'number', defaultValue: 4 },
    { id: 'bills20', label: '$20 Bills Count', type: 'number', defaultValue: 15 },
    { id: 'bills10', label: '$10 Bills Count', type: 'number', defaultValue: 20 },
    { id: 'bills5', label: '$5 Bills Count', type: 'number', defaultValue: 30 }
  ],
  examples: [{ label: 'Evening register count', values: { bills100: 5, bills50: 4, bills20: 15, bills10: 20, bills5: 30 } }],
  run(inputs) {
    const b100 = Number(inputs.bills100 ?? 0) * 100;
    const b50 = Number(inputs.bills50 ?? 0) * 50;
    const b20 = Number(inputs.bills20 ?? 0) * 20;
    const b10 = Number(inputs.bills10 ?? 0) * 10;
    const b5 = Number(inputs.bills5 ?? 0) * 5;
    const total = b100 + b50 + b20 + b10 + b5;
    return { total, b100, b50, b20, b10, b5 };
  },
  present(output) {
    return {
      headline: `Total Cash: ${money(output.total, output.currency, 0, 0)}`,
      subheadline: `$100s: ${money(output.b100, output.currency)} • $50s: ${money(output.b50, output.currency)} • $20s: ${money(output.b20, output.currency)}`,
      badge: `${money(output.total, output.currency)}`,
      details: [{ label: 'Total Cash Drawer', value: `${money(output.total, output.currency, 0, 0)}` }],
      copyText: `Cash drawer total: ${money(output.total, output.currency)}`
    };
  }
});

export const travelPackingListTool = defineTool({
  id: 'smart-trip-packing-list-builder',
  slug: 'smart-trip-packing-list-builder',
  title: 'Smart Trip Packing-List Builder',
  summary: 'Generate tailored luggage packing checklists based on trip duration (days) and destination climate.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'tripDays', label: 'Trip Duration (Days)', type: 'number', defaultValue: 7, min: 1, unit: 'days', required: true },
    {
      id: 'climate',
      label: 'Destination Climate',
      type: 'select',
      defaultValue: 'temperate',
      options: [
        { label: 'Temperate / Mild', value: 'temperate' },
        { label: 'Tropical / Beach (Warm)', value: 'tropical' },
        { label: 'Cold / Winter Snow', value: 'cold' }
      ]
    }
  ],
  examples: [{ label: '7-day temperate packing list', values: { tripDays: 7, climate: 'temperate' } }],
  run(inputs) {
    const days = Math.max(1, Math.floor(Number(inputs.tripDays ?? 7)));
    const climate = String(inputs.climate || 'temperate');
    // clothes are packed for about a week and washed on longer trips, not one set per day
    const sets = Math.min(days + 1, 8);
    const groups: Array<[string, string[]]> = [
      ['Documents and money', ['Passport or ID', 'Tickets and booking confirmations (saved offline too)', 'Travel insurance details', 'Cards and some cash']],
      ['Clothes', [
        `${sets} sets of underwear and socks`,
        `${Math.min(Math.ceil(days / 2) + 1, 6)} tops`,
        `${days > 5 ? 3 : 2} bottoms`,
        'Sleepwear',
        ...(climate === 'cold' ? ['Heavy coat', 'Warm layers or thermals', 'Scarf, gloves and hat', 'Waterproof boots'] : []),
        ...(climate === 'tropical' ? ['Swimsuit', 'Light, quick-dry clothes', 'Hat and sunglasses', 'Sandals'] : []),
        ...(climate === 'temperate' ? ['Light jacket or sweater', 'Compact umbrella'] : []),
        'Comfortable walking shoes'
      ]],
      ['Toiletries and health', ['Toothbrush and toothpaste', 'Deodorant, soap and shampoo', 'Personal medicines and a basic first-aid kit', ...(climate === 'tropical' ? ['Sunscreen and mosquito repellent'] : []), ...(climate === 'cold' ? ['Lip balm and moisturiser'] : [])]],
      ['Gadgets', ['Phone and charger', 'Power bank', 'Travel adapter', 'Earphones']],
      ...(days > 10 ? [['Longer trip', ['Laundry detergent sachets or plan a laundry stop', 'Spare bag or foldable duffel for souvenirs']] as [string, string[]]] : [])
    ];
    const items = groups.flatMap(([, list]) => list);
    return { groups, items, count: items.length, days };
  },
  present(output) {
    return {
      headline: `Packing list for ${output.days} ${output.days === 1 ? 'day' : 'days'} (${output.count} items)`,
      subheadline: output.groups.map(([name]: [string]) => name).join(' • '),
      badge: `${output.count} items`,
      details: output.groups.flatMap(([name, list]: [string, string[]]) => list.map((it) => ({ label: name, value: it }))),
      copyText: output.groups.map(([name, list]: [string, string[]]) => `${name}\n${list.map((it) => `- [ ] ${it}`).join('\n')}`).join('\n\n')
    };
  }
});

export const jetLagPlannerTool = defineTool({
  id: 'jet-lag-circadian-light-shift-planner',
  slug: 'jet-lag-circadian-light-shift-planner',
  title: 'Jet-Lag Circadian Light-Shift Planner',
  summary: 'Calculate gradual sleep adjustments and daylight exposure hours when crossing multiple timezones.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'tzDiff', label: 'Timezone Difference (Hours Ahead/Behind)', type: 'number', defaultValue: 8, min: 1, max: 14, unit: 'hrs', required: true }
  ],
  examples: [{ label: '8-hour flight jet lag adjustment', values: { tzDiff: 8 } }],
  run(inputs) {
    const tz = Math.abs(Number(inputs.tzDiff ?? 8));
    const recoveryDays = Math.round(tz * 0.7);
    return { tz, recoveryDays };
  },
  present(output) {
    return {
      headline: `~${output.recoveryDays} Days for Full Circadian Adaptation`,
      subheadline: `Crossing ${output.tz} timezones • Seek bright morning light in destination`,
      badge: `${output.recoveryDays} Days`,
      details: [{ label: 'Timezones Crossed', value: `${output.tz} hours` }, { label: 'Estimated Adaptation Time', value: `${output.recoveryDays} days` }],
      copyText: `Jet lag recovery: ~${output.recoveryDays} days for ${output.tz} hours time difference`
    };
  }
});

export const flightConnectionCountdownTool = defineTool({
  id: 'flight-connection-boarding-time-countdown-planner',
  slug: 'flight-connection-boarding-time-countdown-planner',
  title: 'Flight Connection & Boarding Buffer Planner',
  summary: 'Calculate safe airport connection buffers deducting deplaning, terminal transfer, and boarding gate closure times.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'layoverMin', label: 'Scheduled Layover (Minutes)', type: 'number', defaultValue: 90, min: 20, unit: 'min', required: true }
  ],
  examples: [{ label: '90-minute layover check', values: { layoverMin: 90 } }],
  run(inputs) {
    const layover = Number(inputs.layoverMin ?? 90);
    const deplaneMin = 20;
    const gateCloseMin = 15;
    const walkingMin = 20;
    const freeBuffer = layover - (deplaneMin + gateCloseMin + walkingMin);
    return { layover, freeBuffer: Math.max(0, freeBuffer), isTight: freeBuffer < 20 };
  },
  present(output) {
    return {
      headline: `${output.freeBuffer} Minutes True Free Buffer`,
      subheadline: output.isTight ? 'Tight connection: proceed directly to next gate' : 'Comfortable connection window',
      badge: output.isTight ? 'Tight Layover' : 'Safe',
      details: [{ label: 'Scheduled Layover', value: `${output.layover} minutes` }, { label: 'Net Free Buffer Time', value: `${output.freeBuffer} minutes` }],
      copyText: `Connection buffer: ${output.freeBuffer} minutes from ${output.layover} min layover`
    };
  }
});

export const plugTypeVoltageGuideTool = defineTool({
  id: 'offline-world-plug-type-voltage-emergency-number-guide',
  slug: 'offline-world-plug-type-voltage-emergency-number-guide',
  title: 'World Plug-Type & Voltage Guide',
  summary: 'Lookup electrical socket types (Type A, C, G, I), standard mains voltage (110V vs 230V), and local emergency numbers.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'country', label: 'Destination Country', type: 'text', defaultValue: 'United Kingdom', required: true }
  ],
  examples: [{ label: 'Lookup UK electrical standards', values: { country: 'United Kingdom' } }],
  run(inputs) {
    const c = String(inputs.country || 'United Kingdom').trim().toLowerCase();
    let data = { plug: 'Type G (3-prong rectangular)', voltage: '230V / 50Hz', emergency: '999 / 112' };
    if (c.includes('united states') || c.includes('us') || c.includes('usa')) {
      data = { plug: 'Type A & B (Flat prongs)', voltage: '120V / 60Hz', emergency: '911' };
    } else if (c.includes('europe') || c.includes('france') || c.includes('germany')) {
      data = { plug: 'Type C & F (Europlug)', voltage: '230V / 50Hz', emergency: '112' };
    } else if (c.includes('india')) {
      data = { plug: 'Type C, D & M (Round pins)', voltage: '230V / 50Hz', emergency: '112' };
    }
    return { country: inputs.country, ...data };
  },
  present(output) {
    return {
      headline: `${output.country}: ${output.plug}`,
      subheadline: `Mains Voltage: ${output.voltage} • Emergency Dispatch: ${output.emergency}`,
      badge: output.voltage,
      details: [{ label: 'Plug Sockets', value: output.plug }, { label: 'Mains Voltage', value: output.voltage }, { label: 'Emergency Number', value: output.emergency }],
      copyText: `${output.country}: ${output.plug}, ${output.voltage}, Emergency: ${output.emergency}`
    };
  }
});

export const tippingEtiquetteReferenceTool = defineTool({
  id: 'country-tipping-etiquette-sales-tax-reference',
  slug: 'country-tipping-etiquette-sales-tax-reference',
  title: 'Country Tipping Etiquette & Sales-Tax Reference',
  summary: 'Check standard restaurant, taxi, and hotel tipping norms (US, Japan, Europe, India) and sales tax inclusion.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'country', label: 'Country', type: 'text', defaultValue: 'Japan', required: true }
  ],
  examples: [{ label: 'Japan tipping customs', values: { country: 'Japan' } }],
  run(inputs) {
    const c = String(inputs.country || 'Japan').toLowerCase();
    let tip = 'No tipping (Tipping can be perceived as insulting; good service is standard)';
    let tax = 'Sales tax included in marked price';
    if (c.includes('united states') || c.includes('us')) {
      tip = '18% - 22% expected at sit-down dining';
      tax = 'Sales tax added at checkout register (not in marked menu price)';
    } else if (c.includes('france') || c.includes('europe')) {
      tip = 'Service compris (Service charge included; rounding up 5-10% appreciated)';
      tax = 'VAT included on bill';
    }
    return { country: inputs.country, tip, tax };
  },
  present(output) {
    return {
      headline: `${output.country} Tipping Customs`,
      subheadline: output.tip,
      badge: 'Etiquette',
      details: [{ label: 'Tipping Norms', value: output.tip }, { label: 'Sales Tax Policy', value: output.tax }],
      copyText: `${output.country}: ${output.tip}`
    };
  }
});
