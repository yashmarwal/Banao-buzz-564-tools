import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  keyOf, runDiscovery, WINDOW_HOURS, type HistoryRow, type ReportBody
} from '@/lib/discovery/discovery';
import { collectCandidates } from '@/lib/discovery/sources';
import { askModel, type ModelEnv } from '@/lib/discovery/model';

/**
 * The daily open-source report. Vercel calls this once a day at 05:00 IST (see vercel.json) with CRON_SECRET; nobody
 * else can run it. The keys (GitHub, Gemini, the database service key) live only on the server.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// The run checks GitHub and asks Gemini; 60 seconds is the longest every Vercel plan allows. Past it, Vercel stops the run
// before anything is saved, so the work is kept well inside it (searches and checks run a few at a time).
export const maxDuration = 60;

function missing(): string[] {
  const out = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter((name) => !process.env[name]);
  if (!process.env.GEMINI_API_KEY) out.push('GEMINI_API_KEY');
  return out;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'not allowed' }, { status: 401 });
  }
  const absent = missing();
  if (absent.length) {
    return NextResponse.json({ error: 'not configured', missing: absent }, { status: 503 });
  }

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string, {
    auth: { persistSession: false }
  });
  const githubToken = process.env.GITHUB_TOKEN || undefined;
  const modelEnv: ModelEnv = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL
  };
  let provider = '';

  // One line per run (see oss_run_log), so a missed or failed day shows its reason. Quiet if the table is not there yet.
  const logId = await db.from('oss_run_log').insert({}).select('id').single().then((r) => r.data?.id as number | undefined, () => undefined);
  const finishLog = async (outcome: string, detail: string) => {
    if (logId === undefined) return;
    await db.from('oss_run_log').update({ finished_at: new Date().toISOString(), outcome, detail: detail.slice(0, 500) }).eq('id', logId).then(() => undefined, () => undefined);
  };

  let outcome: Awaited<ReturnType<typeof runDiscovery>>;
  try {
    outcome = await runDiscovery({
    now: () => new Date(),
    candidates: (since) => collectCandidates(fetch as any, githubToken, since),
    history: async () => {
      const { data, error } = await db.from('oss_repo_history').select('url, last_reported, pushed_at');
      if (error) throw new Error(error.message);
      return new Map((data ?? []).map((row: any) => [keyOf(row.url), { last_reported: row.last_reported, pushed_at: row.pushed_at } as HistoryRow]));
    },
    ask: async (prompt) => {
      const answer = await askModel(prompt, modelEnv, fetch as any);
      provider = answer.provider;
      return answer.text;
    },
    save: async (report, history) => {
      const { error } = await db.from('oss_reports').insert({
        window_from: report.window_from.toISOString(),
        window_to: report.window_to.toISOString(),
        candidates_checked: report.candidates_checked,
        body: { ...(report.body as ReportBody), model_provider: provider }
      });
      if (error) throw new Error(error.message);
      if (history.length) {
        const now = new Date().toISOString();
        const { error: hErr } = await db.from('oss_repo_history').upsert(
          history.map((h) => ({ url: h.url, last_reported: now, stars_at_report: h.stars, pushed_at: h.pushed_at })),
          { onConflict: 'url' }
        );
        if (hErr) throw new Error(hErr.message);
      }
    },
    purge: async () => {
      await db.rpc('purge_discovery');
    }
    });
  } catch (err) {
    await finishLog('failed', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'run failed' }, { status: 500 });
  }
  await finishLog(outcome.saved ? 'saved' : 'skipped', outcome.reason);

  return NextResponse.json({ ...outcome, window_hours: WINDOW_HOURS, provider: provider || null });
}

export const POST = GET;
