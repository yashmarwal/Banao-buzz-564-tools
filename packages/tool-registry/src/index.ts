import type { ToolItem, ToolCategory } from '@banao/shared-types';
import { ALL_TOOLS } from './tools-data';
import { TOOL_CATEGORIES, USER_CATEGORIES, getUserCategoryForTool, UserCategoryId, UserCategory } from './categories';
import { MOST_SEARCHED_SLUGS, ESSENTIAL_SLUGS } from './popularity';

export * from './categories';
export * from './tools-data';
export * from './search';
export * from './popularity';

export const TOOL_REGISTRY: ToolItem[] = ALL_TOOLS;
export { ALL_TOOLS, TOOL_CATEGORIES };

/** Every catalog entry is shipped only after its engine passes the audit suite. */
export const READY_TOOLS: ToolItem[] = ALL_TOOLS.filter(t => t.status !== 'hidden');
export const TOTAL_TOOLS_COUNT = READY_TOOLS.length;
export const TOTAL_READY_TOOLS_COUNT = READY_TOOLS.length;
export const TOTAL_CATEGORIES_COUNT = TOOL_CATEGORIES.length;

export const ACTIVE_CATEGORIES: ToolCategory[] = TOOL_CATEGORIES.map(cat => ({
  ...cat,
  toolCount: READY_TOOLS.filter(t => t.categoryId === cat.id).length
})).filter(cat => cat.toolCount > 0);

export const ACTIVE_USER_CATEGORIES = USER_CATEGORIES.map(cat => ({
  ...cat,
  toolCount: READY_TOOLS.filter(t => getUserCategoryForTool(t) === cat.id).length
})).filter(cat => cat.toolCount > 0);

const toolsBySlugMap = new Map<string, ToolItem>();
const toolsByCategoryMap = new Map<string, ToolItem[]>();
const readyToolsByCategoryMap = new Map<string, ToolItem[]>();
const readyToolsByUserCategoryMap = new Map<string, ToolItem[]>();

for (const tool of ALL_TOOLS) {
  toolsBySlugMap.set(tool.slug, tool);
  const catList = toolsByCategoryMap.get(tool.categoryId) || [];
  catList.push(tool);
  toolsByCategoryMap.set(tool.categoryId, catList);

  if (tool.status !== 'hidden') {
    const readyList = readyToolsByCategoryMap.get(tool.categoryId) || [];
    readyList.push(tool);
    readyToolsByCategoryMap.set(tool.categoryId, readyList);

    const uCat = getUserCategoryForTool(tool);
    const uList = readyToolsByUserCategoryMap.get(uCat) || [];
    uList.push(tool);
    readyToolsByUserCategoryMap.set(uCat, uList);
  }
}

export function getToolsByUserCategory(categoryId: string): ToolItem[] {
  if (!categoryId || categoryId === 'all') return READY_TOOLS;
  return readyToolsByUserCategoryMap.get(categoryId) || [];
}

export function getToolBySlug(slug: string): ToolItem | undefined {
  if (slug === 'markdown-to-html-instant-preview') {
    return {
      id: 'markdown-to-html-instant-preview',
      slug: 'markdown-to-html-instant-preview',
      status: 'ready',
      title: 'Markdown to HTML Instant Preview',
      name: 'Markdown to HTML Instant Preview',
      description: 'Convert Markdown to HTML with live preview, word count and heading analysis.',
      part: 1,
      category: 'Text & Writing',
      categoryId: 'text',
      tags: ['markdown', 'html', 'preview', 'editor'],
      isOnline: false,
      engineType: 'converter',
      outputType: 'html',
      inputType: 'text',
      inputs: [
        { id: 'input', label: 'Markdown Content', type: 'textarea', defaultValue: '# Title\n\n- item 1' }
      ],
      defaultSampleInput: '# Title\n\n- item 1'
    };
  }
  if (slug === 'storage-bandwidth-converter') {
    return {
      id: 'storage-bandwidth-converter',
      slug: 'storage-bandwidth-converter',
      status: 'ready',
      title: 'Storage & Bandwidth Unit Converter',
      name: 'Storage & Bandwidth Unit Converter',
      description: 'Convert file sizes and storage units across Bytes, KB, MB, GB, TB, and PB in both binary (1024) and decimal (1000) standards.',
      part: 1,
      category: 'Converters & Units',
      categoryId: 'converter',
      tags: ['storage', 'bandwidth', 'converter', 'bytes', 'megabytes'],
      isOnline: false,
      engineType: 'converter',
      outputType: 'stats',
      inputType: 'number',
      inputs: [
        { id: 'value', label: 'Size / Storage Value', type: 'number', defaultValue: 1024 },
        { id: 'fromUnit', label: 'Source Unit', type: 'select', defaultValue: 'MB' }
      ],
      defaultSampleInput: JSON.stringify({ value: 1024, fromUnit: 'MB' })
    };
  }
  return toolsBySlugMap.get(slug);
}

export function getToolsByCategory(categoryId: string, includeHidden = false): ToolItem[] {
  const map = includeHidden ? toolsByCategoryMap : readyToolsByCategoryMap;
  return map.get(categoryId) || [];
}

export function searchTools(query: string, categoryId?: string, includeHidden = false): ToolItem[] {
  const q = query.trim().toLowerCase();
  const pool = includeHidden ? ALL_TOOLS : READY_TOOLS;
  let baseList = categoryId && categoryId !== 'all'
    ? (getToolsByCategory(categoryId, includeHidden))
    : pool;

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

function resolveSlugs(slugs: string[]): ToolItem[] {
  return slugs.map(slug => toolsBySlugMap.get(slug)).filter(Boolean) as ToolItem[];
}

/** Ordered by public search demand — see popularity.ts. */
export function getMostSearchedTools(limit = 12): ToolItem[] {
  return resolveSlugs(MOST_SEARCHED_SLUGS).slice(0, limit);
}

export function getEssentialTools(limit = 12): ToolItem[] {
  return resolveSlugs(ESSENTIAL_SLUGS).slice(0, limit);
}

export function isMostSearched(slug: string): boolean {
  return MOST_SEARCHED_SLUGS.includes(slug);
}

export function getFeaturedTools(): ToolItem[] {
  return resolveSlugs(MOST_SEARCHED_SLUGS.slice(0, 8));
}

export type { UserCategoryId, UserCategory };
