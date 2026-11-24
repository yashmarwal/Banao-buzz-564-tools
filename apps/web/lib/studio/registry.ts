import { READY_TOOLS, getToolBySlug } from '@banao/tool-registry';
import { getToolDefinition } from '@banao/tool-engines';
import type { ToolItem } from '@banao/shared-types';
import type { ToolLike } from './tray';

/** Tools worth showing first to someone with nothing open. Missing slugs are skipped. */
export const STARTER_SLUGS = ['pdf-merger', 'pdf-compressor', 'image-compressor', 'percentage-calculator', 'qr-code-generator'];

// The registry hands back a fresh object for a couple of tools on every lookup. A new object makes
// useToolSession think the tool changed and reset its inputs, so keep one stable object per slug.
const toolCache = new Map<string, ToolItem | null>();
export const openableTool = (slug: string): ToolItem | null => {
  if (!toolCache.has(slug)) {
    const tool = getToolBySlug(slug);
    toolCache.set(slug, tool && tool.status !== 'hidden' ? tool : null);
  }
  return toolCache.get(slug) ?? null;
};

// Every tool that has a form definition, used to work out where a Tray item can be sent.
let toolListCache: ToolLike[] | null = null;
export function studioToolList(): ToolLike[] {
  if (!toolListCache) {
    toolListCache = READY_TOOLS
      .map((t) => ({ slug: t.slug, title: t.title, inputs: getToolDefinition(t.slug)?.inputs ?? [] }))
      .filter((t) => t.inputs.length > 0);
  }
  return toolListCache;
}
