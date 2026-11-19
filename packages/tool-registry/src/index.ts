import { ToolItem, ToolCategory } from '@banao/shared-types';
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
