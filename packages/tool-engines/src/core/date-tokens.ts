/** "@today", "@today+30", "@today-70": a date relative to the person's own today, so sample dates never go stale. */
export function resolveDateToken(value: unknown, now: Date = new Date()): unknown {
  if (typeof value !== 'string') return value;
  const m = /^@today([+-]\d+)?$/.exec(value);
  if (!m) return value;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (m[1] ? Number(m[1]) : 0));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function resolveDateTokens<T extends Record<string, any>>(values: T): T {
  const out: Record<string, any> = {};
  for (const k of Object.keys(values)) out[k] = resolveDateToken(values[k]);
  return out as T;
}
