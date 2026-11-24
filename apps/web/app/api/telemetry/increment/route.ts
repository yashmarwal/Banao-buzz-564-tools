import { NextRequest, NextResponse } from 'next/server';
import { getToolBySlug } from '@banao/tool-registry';
import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

// In-memory sliding rate limiter per client IP: max 60 increments per minute
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();

  // Bound memory: drop expired buckets once the map grows, so spoofed IPs cannot
  // leak memory for the lifetime of the server process.
  if (rateLimitMap.size > 5000) {
    for (const [key, value] of rateLimitMap) {
      if (value.resetAt <= now) rateLimitMap.delete(key);
    }
  }

  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (entry.count >= 60) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

  // 1. Sliding Window Rate Limiting
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too Many Requests', message: 'Rate limit exceeded. Maximum 60 sync requests per minute.' },
      {
        status: 429,
        headers: {
          'Retry-After': '60',
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  // 2. Enforce Authentication Requirement (Anonymous usage stays 100% local)
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      {
        error: 'Unauthorized',
        message: 'Anonymous usage stays strictly local. An authenticated session is required to sync telemetry.'
      },
      { status: 401 }
    );
  }

  // 3. Parse and Validate Request Payload
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Bad Request', message: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const { toolSlug, delta = 1 } = body || {};

  if (!toolSlug || typeof toolSlug !== 'string' || toolSlug.length < 2 || toolSlug.length > 128) {
    return NextResponse.json(
      { error: 'Invalid tool slug', message: 'toolSlug must be a string between 2 and 128 characters.' },
      { status: 400 }
    );
  }

  // 4. Validate Slug against Launch Catalog
  const tool = getToolBySlug(toolSlug);
  if (!tool) {
    return NextResponse.json(
      { error: 'Not Found', message: `Tool slug "${toolSlug}" is not registered in the launch catalog.` },
      { status: 404 }
    );
  }

  const safeDelta = Math.max(1, Math.min(100, Number(delta) || 1));

  // 5. Verify Supabase Configuration
  if (!isSupabaseConfigured || !env.supabaseUrl || !env.supabaseAnonKey) {
    return NextResponse.json(
      { error: 'Service Unavailable', message: 'Database connection is not configured on this installation.' },
      { status: 503 }
    );
  }

  // 6. Forward Authorization Header to Supabase Client for RLS Verification
  try {
    const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      },
      global: {
        headers: {
          Authorization: authHeader
        }
      }
    });

    const { data, error } = await supabase.rpc('increment_tool_usage', {
      p_tool_id: tool.slug,
      p_category_id: tool.categoryId || 'general',
      p_delta: safeDelta
    });

    if (error) {
      const isAuthError = error.code === '42501' || error.message.includes('Unauthorized');
      return NextResponse.json(
        { error: error.message },
        { status: isAuthError ? 403 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      toolSlug: tool.slug,
      usageCount: data
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: err.message || 'Failed to sync tool telemetry' },
      { status: 500 }
    );
  }
}
