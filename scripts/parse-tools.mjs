import fs from 'fs';
import path from 'path';

const rawText = fs.readFileSync('scripts/raw-tools.txt', 'utf-8');
const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);

let currentPart = 1;
let currentCategory = '';
let currentCategoryId = '';
const categoriesMap = new Map();
const tools = [];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[↔→\/\\+&]/g, '-')
    .replace(/[^a-z0-9\- ]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function determineEngineType(title, desc, cat) {
  const t = (title + ' ' + desc + ' ' + cat).toLowerCase();
  if (t.includes('sql') || t.includes('parquet') || t.includes('duckdb') || t.includes('pivot table') || t.includes('csv') || t.includes('json-to-sql') || t.includes('excel')) return 'data-query';
  if (t.includes('stl') || t.includes('3d') || t.includes('cad') || t.includes('gltf') || t.includes('obj') || t.includes('mesh') || t.includes('step') || t.includes('panorama')) return '3d-spatial';
  if (t.includes('gamepad') || t.includes('keyboard') || t.includes('mouse') || t.includes('refresh rate') || t.includes('dead pixel') || t.includes('webcam') || t.includes('microphone live') || t.includes('battery status') || t.includes('device motion') || t.includes('hardware') || t.includes('speaker water-eject') || t.includes('midi')) return 'hardware-probe';
  if (t.includes('kubernetes') || t.includes('docker') || t.includes('.gitignore') || t.includes('commit') || t.includes('github actions') || t.includes('terraform') || t.includes('nginx') || t.includes('systemd') || t.includes('openapi') || t.includes('semver') || t.includes('graphql schema') || t.includes('protobuf') || t.includes('iam policy') || t.includes('regex-to-railroad')) return 'devops-builder';
  if (t.includes('license') || t.includes('privacy policy') || t.includes('terms of service') || t.includes('nda') || t.includes('dmca') || t.includes('contributing.md') || t.includes('security.md') || t.includes('disclaimer') || t.includes('post-mortem') || t.includes('agreement')) return 'legal-template';
  if (t.includes('geojson') || t.includes('gpx') || t.includes('shapefile') || t.includes('kml') || t.includes('latitude') || t.includes('coordinate') || t.includes('sun path') || t.includes('sunrise') || t.includes('moon phase') || t.includes('solar panel') || t.includes('geospatial') || t.includes('map scale')) return 'gis-geo';
  if (t.includes('audio') || t.includes('synth') || t.includes('tuner') || t.includes('metronome') || t.includes('drum machine') || t.includes('chord') || t.includes('bpm') || t.includes('waveform') || t.includes('chiptune') || t.includes('speech-to-text') || t.includes('voice recorder') || t.includes('tone')) return 'audio-synth';
  if (t.includes('canvas') || t.includes('image') || t.includes('photo') || t.includes('svg') || t.includes('gradient') || t.includes('palette') || t.includes('crop') || t.includes('gif') || t.includes('qr') || t.includes('barcode') || t.includes('pixel art') || t.includes('lut') || t.includes('halftone')) return 'canvas-graphics';
  if (t.includes('hash') || t.includes('encrypt') || t.includes('jwt') || t.includes('password') || t.includes('uuid') || t.includes('base64') || t.includes('totp') || t.includes('ssh') || t.includes('ssl') || t.includes('certificate') || t.includes('hmac') || t.includes('bcrypt') || t.includes('crypto')) return 'crypto';
  if (t.includes('format') || t.includes('minify') || t.includes('beautif') || t.includes('indent') || t.includes('validate') || t.includes('json') || t.includes('xml')) return 'formatter';
  if (t.includes('convert') || t.includes('to pdf') || t.includes('to json') || t.includes('to ') || t.includes('leftrightarrow') || t.includes('↔')) return 'converter';
  if (t.includes('word') || t.includes('diff') || t.includes('readability') || t.includes('teleprompter') || t.includes('markdown') || t.includes('slug') || t.includes('text') || t.includes('lorem') || t.includes('case') || t.includes('spell') || t.includes('anagram')) return 'text-analysis';
  if (t.includes('game') || t.includes('puzzle') || t.includes('simulator') || t.includes('whiteboard') || t.includes('diagram') || t.includes('mind map') || t.includes('bracket') || t.includes('dice') || t.includes('chess') || t.includes('sudoku') || t.includes('typer')) return 'interactive-sandbox';
  return 'calculator';
}

function determineOutputType(engineType, title) {
  if (engineType === 'canvas-graphics' || title.includes('PNG') || title.includes('SVG') || title.includes('Photo') || title.includes('Map')) return 'canvas';
  if (engineType === 'audio-synth') return 'audio';
  if (engineType === 'formatter' || engineType === 'devops-builder') return 'code';
  if (engineType === 'data-query') return 'table';
  if (engineType === 'calculator') return 'stats';
  if (engineType === 'legal-template') return 'text';
  if (title.includes('PDF') || title.includes('ZIP') || title.includes('Export')) return 'download';
  return 'text';
}

for (const line of lines) {
  if (line.startsWith('Part 1:')) {
    currentPart = 1;
    continue;
  } else if (line.startsWith('Part 2:')) {
    currentPart = 2;
    continue;
  } else if (line.startsWith('Part 3:')) {
    currentPart = 3;
    continue;
  }

  // Check if category header: e.g. "1. Calculators & Units (38 Tools)"
  const catMatch = line.match(/^\d+\.\s+(.*?)(?:\s+\((\d+)\s+Tools?\))?(?:\s+\((\d+)\s+Features?\))?$/);
  if (catMatch) {
    const rawCat = catMatch[1].trim();
    currentCategory = rawCat;
    currentCategoryId = slugify(rawCat);
    if (!categoriesMap.has(currentCategoryId)) {
      categoriesMap.set(currentCategoryId, {
        id: currentCategoryId,
        title: currentCategory,
        part: currentPart,
        description: `High-performance browser tools for ${currentCategory}. 100% ephemeral and private.`,
        iconName: getCategoryIcon(currentCategoryId),
        toolCount: 0
      });
    }
    continue;
  }

  // Check if tool line: "Name — Description" or "Name -- Description"
  const splitIndex = line.indexOf('—') !== -1 ? line.indexOf('—') : line.indexOf('--');
  if (splitIndex !== -1) {
    const rawTitle = line.substring(0, splitIndex).trim();
    const rawDesc = line.substring(splitIndex + (line.includes('—') ? 1 : 2)).trim();
    const isOnline = rawTitle.includes('(Online)') || rawDesc.includes('(Online)');
    const cleanTitle = rawTitle.replace(/\s*\(Online\)/g, '').trim();
    const slug = slugify(cleanTitle);

    const engineType = determineEngineType(cleanTitle, rawDesc, currentCategory);
    const outputType = determineOutputType(engineType, cleanTitle);

    // Extract tags
    const words = (cleanTitle + ' ' + currentCategory)
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !['and', 'the', 'for', 'with', 'from', 'tool', 'tools'].includes(w));
    const tags = Array.from(new Set(words));

    const tool = {
      id: slug,
      slug,
      title: cleanTitle,
      description: rawDesc,
      part: currentPart,
      category: currentCategory,
      categoryId: currentCategoryId,
      tags,
      isOnline,
      engineType,
      outputType,
      inputs: [
        {
          id: 'input',
          label: 'Primary Input / Data',
          type: engineType === 'calculator' ? 'number' : 'textarea',
          defaultValue: getDefaultValue(engineType, cleanTitle),
          placeholder: 'Enter values, text, or parameters...'
        }
      ]
    };

    tools.push(tool);
    if (categoriesMap.has(currentCategoryId)) {
      categoriesMap.get(currentCategoryId).toolCount++;
    }
  }
}

function getCategoryIcon(catId) {
  if (catId.includes('calculator')) return 'Calculator';
  if (catId.includes('pdf')) return 'FileText';
  if (catId.includes('image')) return 'Image';
  if (catId.includes('developer') || catId.includes('security')) return 'Terminal';
  if (catId.includes('audio') || catId.includes('video')) return 'Video';
  if (catId.includes('business') || catId.includes('finance')) return 'Briefcase';
  if (catId.includes('ai') || catId.includes('ocr')) return 'Cpu';
  if (catId.includes('p2p') || catId.includes('interactive')) return 'Zap';
  if (catId.includes('data') || catId.includes('sql')) return 'Database';
  if (catId.includes('3d') || catId.includes('cad')) return 'Box';
  if (catId.includes('hardware')) return 'Sliders';
  if (catId.includes('css') || catId.includes('design')) return 'Palette';
  if (catId.includes('music')) return 'Music';
  if (catId.includes('math') || catId.includes('science')) return 'Binary';
  if (catId.includes('reading') || catId.includes('writing')) return 'BookOpen';
  if (catId.includes('gis') || catId.includes('map')) return 'Compass';
  if (catId.includes('genetics') || catId.includes('health')) return 'Activity';
  if (catId.includes('photography') || catId.includes('cinema')) return 'Camera';
  if (catId.includes('electronics') || catId.includes('iot')) return 'Radio';
  if (catId.includes('legal') || catId.includes('compliance')) return 'ShieldCheck';
  if (catId.includes('social') || catId.includes('creator')) return 'Share2';
  if (catId.includes('gaming')) return 'Gamepad2';
  if (catId.includes('home') || catId.includes('woodwork')) return 'Wrench';
  if (catId.includes('devops') || catId.includes('kubernetes')) return 'Server';
  if (catId.includes('language') || catId.includes('travel')) return 'Globe';
  return 'Wrench';
}

function getDefaultValue(engine, title) {
  const t = title.toLowerCase();
  if (t.includes('json')) return '{\n  "service": "banao-buzz",\n  "status": "active",\n  "tools": 560\n}';
  if (t.includes('sql')) return 'SELECT id, tool_name, category FROM pwa_tools WHERE is_ephemeral = true ORDER BY usage_count DESC;';
  if (t.includes('csv')) return 'name,category,rating\nJSON Formatter,Developer,5\nMortgage Calc,Finance,5';
  if (t.includes('percentage')) return '25';
  if (t.includes('word') && t.includes('counter')) return 'Paste any text here to count words, characters, reading time, and readability metrics instantly.';
  if (t.includes('base64')) return 'Banao Buzz 564: Fast, Private, Offline-First PWA Tools.';
  if (t.includes('hash') || t.includes('sha')) return 'Verify cryptographic hash with Web Crypto API';
  if (t.includes('uuid')) return 'v4';
  if (t.includes('password')) return '16';
  if (engine === 'calculator') return '100';
  return 'Sample input data for testing';
}

console.log(`Parsed ${tools.length} total tools across ${categoriesMap.size} categories.`);

// Output files
const outDir = path.resolve('packages/tool-registry/src');
fs.mkdirSync(outDir, { recursive: true });

// 1. categories.ts
const catCode = `import { ToolCategory } from '@banao/shared-types';

export const TOOL_CATEGORIES: ToolCategory[] = ${JSON.stringify(Array.from(categoriesMap.values()), null, 2)};
`;
fs.writeFileSync(path.join(outDir, 'categories.ts'), catCode, 'utf-8');

// 2. tools-data.ts
const toolsCode = `import { ToolItem } from '@banao/shared-types';

export const ALL_TOOLS: ToolItem[] = ${JSON.stringify(tools, null, 2)};
`;
fs.writeFileSync(path.join(outDir, 'tools-data.ts'), toolsCode, 'utf-8');

// 3. index.ts
const indexCode = `import { ToolItem, ToolCategory } from '@banao/shared-types';
import { ALL_TOOLS } from './tools-data';
import { TOOL_CATEGORIES } from './categories';

export * from './categories';
export * from './tools-data';

export const TOTAL_TOOLS_COUNT = ALL_TOOLS.length;
export const TOTAL_CATEGORIES_COUNT = TOOL_CATEGORIES.length;

const toolsBySlugMap = new Map<string, ToolItem>();
const toolsByCategoryMap = new Map<string, ToolItem[]>();

for (const tool of ALL_TOOLS) {
  toolsBySlugMap.set(tool.slug, tool);
  const catList = toolsByCategoryMap.get(tool.categoryId) || [];
  catList.push(tool);
  toolsByCategoryMap.set(tool.categoryId, catList);
}

export function getToolBySlug(slug: string): ToolItem | undefined {
  return toolsBySlugMap.get(slug);
}

export function getToolsByCategory(categoryId: string): ToolItem[] {
  return toolsByCategoryMap.get(categoryId) || [];
}

export function searchTools(query: string, categoryId?: string): ToolItem[] {
  const q = query.trim().toLowerCase();
  let baseList = categoryId && categoryId !== 'all' 
    ? (toolsByCategoryMap.get(categoryId) || [])
    : ALL_TOOLS;

  if (!q) return baseList;

  return baseList.filter(tool => {
    return (
      tool.title.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.category.toLowerCase().includes(q) ||
      tool.tags.some(t => t.includes(q))
    );
  });
}

export function getFeaturedTools(): ToolItem[] {
  // Return top popular core tools from each domain
  const featuredSlugs = [
    'json-formatter-validator-tree-viewer',
    'image-compressor',
    'mortgage-amortization-calculator',
    'svg-path-optimizer-minifier',
    'base64-text-file-encoder-decoder',
    'word-character-counter',
    'sql-query-formatter-multi-dialect',
    'strong-password-generator',
    'color-palette-generator-analogous-complementary',
    'live-camera-qr-barcode-scanner',
    'markdown-table-generator-formatter',
    'interactive-metronome-with-tap-tempo'
  ];
  return featuredSlugs.map(slug => toolsBySlugMap.get(slug)).filter(Boolean) as ToolItem[];
}
`;
fs.writeFileSync(path.join(outDir, 'index.ts'), indexCode, 'utf-8');

// 4. package.json for packages/tool-registry
const pkgJson = {
  name: "@banao/tool-registry",
  version: "1.0.0",
  main: "src/index.ts",
  types: "src/index.ts",
  dependencies: {
    "@banao/shared-types": "workspace:*"
  }
};
fs.writeFileSync(path.resolve('packages/tool-registry/package.json'), JSON.stringify(pkgJson, null, 2), 'utf-8');

console.log('Successfully generated packages/tool-registry with all tools and search indexes!');
