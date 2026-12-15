import { NextResponse } from 'next/server';

/**
 * Today's exchange rates for the currency converter. The browser asks this same-origin route; the route asks the rate
 * provider and the result is cached for an hour, so a visit sends nothing about the person and rarely reaches the provider.
 * Rates: open.er-api.com (ExchangeRate-API, free, updated daily; attribution shown in the tool).
 */
export const revalidate = 3600;

export async function GET() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`provider ${res.status}`);
    const data = await res.json();
    if (data?.result !== 'success' || typeof data.rates !== 'object') throw new Error('bad answer');
    return NextResponse.json(
      { base: 'USD', updated: data.time_last_update_utc ?? null, rates: data.rates },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
    );
  } catch {
    return NextResponse.json({ error: 'rates unavailable' }, { status: 503 });
  }
}
