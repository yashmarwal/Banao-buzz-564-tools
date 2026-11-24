import { NextRequest, NextResponse } from 'next/server';
import {
  ACTIVE_USER_CATEGORIES,
  READY_TOOLS,
  getToolsByUserCategory,
  getUserCategoryForTool,
  searchToolsSmart
} from '@banao/tool-registry';

export const dynamic = 'force-dynamic';

const MAX_QUERY_LENGTH = 80;
const MAX_LIMIT = 200;

/**
 * Public, read-only catalog API.
 *
 * Runs entirely against the in-memory registry (no database), so it is safe to
 * cache at the edge. Every row comes from a tool that has a passing engine —
 * the endpoint never advertises a hidden or unimplemented tool.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawQuery = (searchParams.get('q') || '').trim();
  const category = (searchParams.get('category') || 'all').trim();
  const rawLimit = Number(searchParams.get('limit') || '');

  if (rawQuery.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: 'Bad Request', message: `q must be ${MAX_QUERY_LENGTH} characters or fewer.` },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (category !== 'all' && !ACTIVE_USER_CATEGORIES.some(c => c.id === category)) {
    return NextResponse.json(
      {
        error: 'Bad Request',
        message: `Unknown category "${category}".`,
        validCategories: ACTIVE_USER_CATEGORIES.map(c => c.id)
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const limit = Number.isFinite(rawLimit) && rawLimit > 0
    ? Math.min(Math.floor(rawLimit), MAX_LIMIT)
    : MAX_LIMIT;

  const matched = rawQuery
    ? searchToolsSmart(rawQuery, category, limit).map(result => result.tool)
    : getToolsByUserCategory(category).slice(0, limit);

  const payload = {
    count: matched.length,
    total: READY_TOOLS.length,
    categories: ACTIVE_USER_CATEGORIES.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      count: c.toolCount
    })),
    tools: matched.map(tool => ({
      slug: tool.slug,
      title: tool.title,
      description: tool.description,
      categoryId: getUserCategoryForTool(tool),
      category: tool.category,
      tags: tool.tags,
      processesOnDevice: !tool.isOnline,
      url: `/tool/${tool.slug}`
    }))
  };

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      'X-Total-Count': String(READY_TOOLS.length)
    }
  });
}
