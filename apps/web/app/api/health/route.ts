import { NextResponse } from 'next/server';
import { TOTAL_TOOLS_COUNT } from '@banao/tool-registry';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    mode: 'ephemeral-zero-retention',
    toolsCount: TOTAL_TOOLS_COUNT || 584,
    timestamp: new Date().toISOString(),
  });
}
