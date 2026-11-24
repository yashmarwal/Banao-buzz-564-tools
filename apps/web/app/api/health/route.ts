import { NextResponse } from 'next/server';
import {
  ACTIVE_USER_CATEGORIES,
  READY_TOOLS,
  TOTAL_READY_TOOLS_COUNT
} from '@banao/tool-registry';
import { isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

/**
 * Operational health probe.
 *
 * Reports only facts the running process can verify: the count of tools with a
 * passing engine, the categories those tools belong to, and whether an optional
 * database is configured. No synthetic latency or uptime numbers.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      mode: 'ephemeral-zero-retention',
      toolsCount: TOTAL_READY_TOOLS_COUNT,
      categoriesCount: ACTIVE_USER_CATEGORIES.length,
      database: isSupabaseConfigured ? 'configured' : 'not-configured',
      toolEngines: 'client-side',
      catalog: READY_TOOLS.length > 0 ? 'available' : 'empty',
      timestamp: new Date().toISOString()
    },
    {
      headers: { 'Cache-Control': 'no-store' }
    }
  );
}
