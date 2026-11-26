'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Loader2 } from 'lucide-react';
import { CloudError, describeCloudError } from '@/lib/cloud/errors';

const TONES = {
  plain: 'bg-surface',
  sun: 'bg-[#FFF3C4] text-pop-ink',
  mint: 'bg-[#E9FBF3]',
  coral: 'bg-[#FFE9E3]'
} as const;

export function Panel({ tone = 'plain', className = '', children, ...rest }: { tone?: keyof typeof TONES } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`rounded-2xl border-2 border-pop-ink p-4 shadow-toon-sm dark:border-black sm:p-5 ${TONES[tone]} ${className}`}>
      {children}
    </div>
  );
}

const BUTTON = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-pop-ink px-4 text-[13px] font-extrabold shadow-toon-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 dark:border-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export function PrimaryButton({ className = '', busy, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} className={`${BUTTON} bg-pop-sun text-pop-ink ${className}`}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ className = '', danger, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) {
  return (
    <button type="button" {...rest} className={`${BUTTON} bg-surface ${danger ? 'text-pop-coral' : 'text-text-primary'} ${className}`}>
      {children}
    </button>
  );
}

const FIELD = 'w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-2 focus:ring-accent-light';

/** A text box with a live "12/100" counter, so nobody is surprised by a limit. */
export function CountedField({ id, label, value, onChange, max, multiline, rows = 3, placeholder, hint, words }: {
  id: string; label: string; value: string; onChange: (v: string) => void; max: number; multiline?: boolean; rows?: number;
  placeholder?: string; hint?: string; words?: number;
}) {
  const wordTotal = words !== undefined ? (value.trim() === '' ? 0 : value.trim().split(/\s+/).length) : 0;
  const over = value.length > max || (words !== undefined && wordTotal > words);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-bold text-text-primary">{label}</label>
      {multiline ? (
        <textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={over} aria-describedby={`${id}-count`} className={FIELD} />
      ) : (
        <input id={id} type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={over} aria-describedby={`${id}-count`} className={`${FIELD} min-h-[44px]`} />
      )}
      <div className="flex items-start justify-between gap-3 text-[11.5px] font-semibold">
        <span className="text-text-muted">{hint}</span>
        <span id={`${id}-count`} className={over ? 'text-pop-coral' : 'text-text-muted'}>
          {words !== undefined ? `${wordTotal}/${words} words · ` : ''}{value.length}/{max}
        </span>
      </div>
    </div>
  );
}

/** Says what went wrong in plain words (see describeCloudError). Announced to screen readers. */
export function ErrorNotice({ error, onRetry }: { error: CloudError | null; onRetry?: () => void }) {
  if (!error) return null;
  const { title, message } = describeCloudError(error);
  return (
    <div role="alert" className="shake flex items-start gap-2.5 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] px-3.5 py-3 text-text-primary">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-pop-coral" aria-hidden="true" />
      <div className="min-w-0 text-[13px]">
        <p className="font-extrabold">{title}</p>
        <p className="mt-0.5 leading-relaxed">{message}</p>
        {onRetry && error.code !== 'forbidden' && error.code !== 'not_found' && (
          <button type="button" onClick={onRetry} className="mt-2 min-h-[36px] rounded-lg border-2 border-pop-ink bg-surface px-3 text-[12px] font-extrabold dark:border-black">Try again</button>
        )}
      </div>
    </div>
  );
}

/** A link on its own row with a Copy button that says when it worked. */
export function CopyLink({ url, label = 'Copy link' }: { url: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <input readOnly aria-label="Link to share" value={url} onFocus={(e) => e.currentTarget.select()} className={`${FIELD} min-h-[44px] min-w-0 flex-1 font-mono text-xs`} />
      <SecondaryButton
        onClick={async () => {
          try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* clipboard blocked: the box above can still be selected */ }
        }}
      >
        {done ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {done ? 'Copied' : label}
      </SecondaryButton>
    </div>
  );
}

export function daysLeft(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

export function Badge({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'mint' | 'coral' }) {
  const colour = tone === 'mint' ? 'bg-[#DDF7EA]' : tone === 'coral' ? 'bg-[#FFE0D6]' : 'bg-canvas';
  return <span className={`inline-flex max-w-full items-center break-words rounded-full border-2 border-border-strong px-2.5 py-0.5 [overflow-wrap:anywhere] text-[11px] font-extrabold ${colour}`}>{children}</span>;
}
